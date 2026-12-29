import "server-only";
import { z } from "zod";
import { SCHEDULE } from "@/content/business";
import { bookableOnline, PROFESSIONALS } from "@/content/professionals";
import { SERVICES, getService } from "@/content/services";
import { BookingError, getAvailability, getBooking } from "../bookings";
import { CalendarError } from "../calendar";
import { formatCOP, quote } from "../pricing";
import { addDays, DATE_RE, daysBetween, formatLongDate, formatTime12, localDate, TIME_RE } from "../time";

const serviceIds = SERVICES.map((s) => s.id) as [string, ...string[]];
const professionalIds = PROFESSIONALS.map((p) => p.id) as [string, ...string[]];

const servicesSchema = {
  type: "array",
  items: { type: "string", enum: serviceIds },
  minItems: 1,
  maxItems: 4,
  description: "Ids de los servicios, en el orden en que se realizarán.",
} as const;

/**
 * Herramientas de Alma en formato neutro (JSON Schema). Cada proveedor de IA
 * las traduce a su propio formato en src/lib/assistant/providers.
 */
export type ToolDef = {
  name: string;
  description: string;
  parameters: { type: "object"; properties: Record<string, unknown>; required: string[]; additionalProperties: false };
};

export const TOOL_DEFS: ToolDef[] = [
  {
    name: "cotizar",
    description:
      "Calcula la cotización exacta de uno o varios servicios (paquete) con los precios de lista vigentes y la duración total de la visita.",
    parameters: {
      type: "object",
      properties: { servicios: servicesSchema },
      required: ["servicios"],
      additionalProperties: false,
    },
  },
  {
    name: "consultar_disponibilidad",
    description:
      "Consulta en la agenda real los horarios de inicio disponibles para una visita (uno o varios servicios seguidos) en un rango de hasta 7 días. Úsala antes de proponer horarios concretos.",
    parameters: {
      type: "object",
      properties: {
        servicios: servicesSchema,
        fecha_desde: { type: "string", description: "Fecha inicial YYYY-MM-DD." },
        fecha_hasta: { type: "string", description: "Fecha final YYYY-MM-DD (opcional, máximo 7 días después)." },
        profesional: { type: "string", enum: professionalIds, description: "Profesional preferido (opcional)." },
      },
      required: ["servicios", "fecha_desde"],
      additionalProperties: false,
    },
  },
  {
    name: "crear_enlace_reserva",
    description:
      "Genera un enlace a la página de reserva con los servicios, fecha, hora y profesional ya seleccionados, para que la persona confirme su cita con sus datos.",
    parameters: {
      type: "object",
      properties: {
        servicios: servicesSchema,
        fecha: { type: "string", description: "YYYY-MM-DD (opcional)." },
        hora: { type: "string", description: "HH:mm en 24 horas (opcional, requiere fecha)." },
        profesional: { type: "string", enum: professionalIds, description: "Profesional preferido (opcional)." },
      },
      required: ["servicios"],
      additionalProperties: false,
    },
  },
  {
    name: "consultar_reserva",
    description:
      "Consulta el estado de una reserva existente con su código y el correo con el que se hizo. Devuelve el detalle y el enlace para gestionarla.",
    parameters: {
      type: "object",
      properties: {
        codigo: { type: "string", description: "Código de reserva, p. ej. K7M4-QX2P." },
        correo: { type: "string", description: "Correo con el que se hizo la reserva." },
      },
      required: ["codigo", "correo"],
      additionalProperties: false,
    },
  },
];

const Services = z.array(z.enum(serviceIds)).min(1).max(4);
const OptDate = z.string().regex(DATE_RE).optional();

const schemas = {
  cotizar: z.object({ servicios: Services }),
  consultar_disponibilidad: z.object({
    servicios: Services,
    fecha_desde: z.string().regex(DATE_RE),
    fecha_hasta: OptDate,
    profesional: z.enum(professionalIds).optional(),
  }),
  crear_enlace_reserva: z.object({
    servicios: Services,
    fecha: OptDate,
    hora: z.string().regex(TIME_RE).optional(),
    profesional: z.enum(professionalIds).optional(),
  }),
  consultar_reserva: z.object({ codigo: z.string().min(4).max(20), correo: z.string().min(3).max(120) }),
};

export type ToolName = keyof typeof schemas;

export const TOOL_STATUS: Record<ToolName, string> = {
  cotizar: "Preparando tu cotización…",
  consultar_disponibilidad: "Consultando la agenda…",
  crear_enlace_reserva: "Preparando tu reserva…",
  consultar_reserva: "Buscando tu reserva…",
};

/** Asigna el profesional preferido al primer servicio que pueda realizar. */
function itemsWithPreference(servicios: string[], profesional?: string) {
  const pro = PROFESSIONALS.find((p) => p.id === profesional);
  let assigned = false;
  return servicios.map((id) => {
    const s = getService(id)!;
    if (pro && !assigned && pro.skills.includes(s.skill)) {
      assigned = true;
      return { serviceId: id, professionalId: pro.id };
    }
    return { serviceId: id };
  });
}

/** Los modelos a veces ponen el año en curso a una fecha del siguiente: se lleva a su próxima ocurrencia. */
export function upcomingDate(date: string, today: string): string {
  if (date >= today) return date;
  const year = Number(today.slice(0, 4));
  const sameYear = `${year}${date.slice(4)}`;
  return sameYear >= today ? sameYear : `${year + 1}${date.slice(4)}`;
}

type ToolResult = { content: string; isError?: boolean };

export async function runTool(name: string, rawInput: unknown): Promise<ToolResult> {
  if (!(name in schemas)) return { content: `Herramienta desconocida: ${name}`, isError: true };
  const parsed = schemas[name as ToolName].safeParse(rawInput);
  if (!parsed.success) {
    return { content: `Entrada inválida: ${parsed.error.issues.map((i) => i.message).join("; ")}`, isError: true };
  }

  try {
    switch (name as ToolName) {
      case "cotizar": {
        const { servicios } = parsed.data as z.infer<typeof schemas.cotizar>;
        const q = quote(servicios);
        return {
          content: JSON.stringify({
            servicios: q.lines.map((l) => ({ nombre: l.name, duracion_min: l.durationMin, precio: formatCOP(l.price) })),
            subtotal: formatCOP(q.subtotal),
            descuento: q.discount ? `${q.discountPercent}% (-${formatCOP(q.discount)})` : "sin descuento",
            total: formatCOP(q.total),
            duracion_total_min: q.durationMin,
          }),
        };
      }

      case "consultar_disponibilidad": {
        const input = parsed.data as z.infer<typeof schemas.consultar_disponibilidad>;
        const today = localDate(new Date());
        // Un inicio pocos días atrás ("esta semana") se recorta a hoy; uno más lejano es un año equivocado.
        const from = daysBetween(input.fecha_desde, today) > 7 ? upcomingDate(input.fecha_desde, today) : input.fecha_desde < today ? today : input.fecha_desde;
        let to = input.fecha_hasta ? upcomingDate(input.fecha_hasta, today) : from;
        if (daysBetween(from, to) > 6) to = addDays(from, 6);
        if (to < from) to = from;
        const days = await getAvailability(from, to, itemsWithPreference(input.servicios, input.profesional));
        return {
          content: JSON.stringify(
            days.map((d) => ({
              fecha: d.date,
              dia: formatLongDate(d.date),
              ...(d.closed
                ? { cerrado: d.closed }
                : d.slots.length
                  ? { horarios: d.slots.map((s) => formatTime12(s.time)), horarios_24h: d.slots.map((s) => s.time) }
                  : { horarios: [], nota: "sin cupos disponibles" }),
            })),
          ),
        };
      }

      case "crear_enlace_reserva": {
        const input = parsed.data as z.infer<typeof schemas.crear_enlace_reserva>;
        if (input.servicios.some((id) => !bookableOnline(getService(id)!))) {
          return { content: "Los rituales en pareja no se reservan en línea: se coordinan por WhatsApp. No entregues enlace de reserva.", isError: true };
        }
        const qs = new URLSearchParams({ servicios: input.servicios.join(",") });
        if (input.profesional) qs.set("profesional", input.profesional);
        const today = localDate(new Date());
        const fecha = input.fecha && upcomingDate(input.fecha, today);
        if (fecha && daysBetween(today, fecha) > SCHEDULE.maxDaysAhead) {
          return { content: `Solo se puede reservar hasta ${SCHEDULE.maxDaysAhead} días en adelante. Pide otra fecha.`, isError: true };
        }
        if (fecha) qs.set("fecha", fecha);
        if (fecha && input.hora) qs.set("hora", input.hora);
        return { content: JSON.stringify({ enlace: `/reservar?${qs}`, ...(fecha ? { dia: formatLongDate(fecha) } : {}) }) };
      }

      case "consultar_reserva": {
        const input = parsed.data as z.infer<typeof schemas.consultar_reserva>;
        const b = await getBooking(input.codigo, { email: input.correo });
        return {
          content: JSON.stringify({
            codigo: b.codeDisplay,
            fecha: b.dateLabel,
            hora: `${formatTime12(b.time)} a ${formatTime12(b.endTime)}`,
            servicios: b.items.map((i) => `${i.name} con ${i.professionals.join(" y ")}`),
            total: formatCOP(b.quote.total),
            puede_modificar_en_linea: b.canModify,
            enlace_gestion: `/mis-reservas?codigo=${b.code}&t=${b.manageToken}`,
          }),
        };
      }
    }
  } catch (err) {
    if (err instanceof BookingError) return { content: err.message, isError: true };
    if (err instanceof CalendarError) {
      console.error("[assistant]", err.message);
      return { content: "La agenda no está disponible en este momento.", isError: true };
    }
    throw err;
  }
  return { content: "Sin resultado", isError: true };
}
