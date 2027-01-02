import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { calendar, type BookingMeta } from "./calendar";
import { mailEnabled, sendSpaMail } from "./mail";
import { addMinutes, formatLongDate, formatTime12, localDate, localTime } from "./time";

/**
 * Historial de reservas, cambios, cancelaciones y asistencia, y avisos al spa.
 * El calendario sigue siendo la fuente de verdad: si el historial o el aviso
 * fallan, la reserva no se afecta. Vive en D1 (mismo binding del asistente) y
 * se borra a los 12 meses. Las notas de salud nunca se guardan aquí.
 */
export type NovedadTipo = "reserva" | "cambio" | "cancelacion" | "confirmada" | "asistio" | "no-asistio";

export type Novedad = {
  id: number;
  fecha: string;
  tipo: NovedadTipo;
  origen: "cliente" | "spa";
  codigo: string;
  nombre: string;
  telefono: string;
  servicios: string;
  cita: string;
  cita_nueva: string | null;
  motivo: string | null;
  por: string | null;
};

const KEEP_DAYS = 365;
const memory: Novedad[] = [];
let ready: Promise<unknown> | undefined;

function database(): D1Database | undefined {
  try {
    return getCloudflareContext().env.USAGE_DB;
  } catch {
    return undefined; // Fuera de Cloudflare (pruebas).
  }
}

function prepare(db: D1Database) {
  ready ??= db
    .batch([
      db.prepare(
        "CREATE TABLE IF NOT EXISTS novedades (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, tipo TEXT NOT NULL, origen TEXT NOT NULL, codigo TEXT NOT NULL, nombre TEXT NOT NULL, telefono TEXT NOT NULL, servicios TEXT NOT NULL, cita TEXT NOT NULL, cita_nueva TEXT, motivo TEXT, por TEXT)",
      ),
      db.prepare("DELETE FROM novedades WHERE fecha < ?").bind(addMinutes(new Date(), -KEEP_DAYS * 1440).toISOString()),
    ])
    .catch((err) => {
      ready = undefined;
      throw err;
    });
  return ready;
}

const when = (d: Date) => `${formatLongDate(localDate(d))}, ${formatTime12(localTime(d))}`;

export async function record(input: {
  tipo: NovedadTipo;
  origen: "cliente" | "spa";
  meta: BookingMeta;
  servicios: string;
  cita: Date;
  citaNueva?: Date;
  /** Valor de la visita, ya con formato. */
  total?: string;
  motivo?: string;
  por?: string;
}): Promise<void> {
  const row: Omit<Novedad, "id"> = {
    fecha: new Date().toISOString(),
    tipo: input.tipo,
    origen: input.origen,
    codigo: input.meta.code,
    nombre: input.meta.name,
    telefono: input.meta.phone,
    servicios: input.servicios,
    cita: input.cita.toISOString(),
    cita_nueva: input.citaNueva?.toISOString() ?? null,
    motivo: input.motivo ?? null,
    por: input.por ?? null,
  };
  const tasks: Promise<unknown>[] = [save(row)];
  // Lo que hace el propio spa no necesita aviso.
  if (input.origen === "cliente") {
    const title = { reserva: input.meta.sol ? "Solicitud por confirmar" : "Nueva reserva", cambio: "Cambio de cita", cancelacion: "Cita cancelada" }[input.tipo as "reserva" | "cambio" | "cancelacion"];
    const date = input.citaNueva ? `Antes: ${when(input.cita)}\nAhora: ${when(input.citaNueva)}` : when(input.cita);
    if (mailEnabled()) {
      tasks.push(
        sendSpaMail({
          title,
          name: row.nombre,
          phone: row.telefono,
          email: input.meta.email,
          services: row.servicios,
          when: when(input.citaNueva ?? input.cita),
          before: input.citaNueva && when(input.cita),
          total: input.total,
          code: `${row.codigo.slice(0, 4)}-${row.codigo.slice(4)}`,
          pending: !!input.meta.sol && input.tipo !== "cancelacion",
          hasNotes: !!input.meta.n,
        }),
      );
    }
    tasks.push(
      calendar().createNotice(
        `${title}: ${row.nombre}`,
        `${input.meta.sol ? "Confírmala en el panel del spa.\n" : ""}${row.servicios}\n${date}\nTeléfono: ${row.telefono}\n\nAviso automático de la página. Puedes borrarlo: no afecta la cita.`,
      ),
    );
  }
  for (const r of await Promise.allSettled(tasks)) {
    if (r.status === "rejected") console.error("[novedades]", r.reason instanceof Error ? r.reason.message : r.reason);
  }
}

async function save(row: Omit<Novedad, "id">) {
  const db = database();
  if (!db) {
    if (process.env.NODE_ENV === "production") throw new Error("Falta el binding USAGE_DB");
    memory.push({ id: memory.length + 1, ...row });
    return;
  }
  await prepare(db);
  await db
    .prepare(
      "INSERT INTO novedades (fecha, tipo, origen, codigo, nombre, telefono, servicios, cita, cita_nueva, motivo, por) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(row.fecha, row.tipo, row.origen, row.codigo, row.nombre, row.telefono, row.servicios, row.cita, row.cita_nueva, row.motivo, row.por)
    .run();
}

export async function listNovedades(limit = 100): Promise<Novedad[]> {
  const db = database();
  if (!db) return [...memory].reverse().slice(0, limit);
  await prepare(db);
  return (await db.prepare("SELECT * FROM novedades ORDER BY id DESC LIMIT ?").bind(limit).all<Novedad>()).results;
}
