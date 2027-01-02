/**
 * Motor de disponibilidad (funciones puras, sin acceso a red).
 *
 * Una visita es una secuencia de servicios que se atienden uno tras otro.
 * Para cada horario candidato se verifica que cada tramo tenga los
 * profesionales necesarios libres, respetando la pausa entre citas.
 */
import { SCHEDULE } from "@/content/business";
import { PROFESSIONALS, type Professional } from "@/content/professionals";
import type { Service } from "@/content/services";
import { isColombianHoliday } from "./holidays";
import {
  addDays,
  addMinutes,
  daysBetween,
  isoWeekday,
  localDate,
  minutesToTime,
  timeToMinutes,
  toInstant,
} from "./time";

export type BusyBlock = {
  start: Date;
  end: Date;
  /** Profesionales ocupados, o "all" si el bloqueo cierra el spa (evento personal del propietario). */
  professionals: string[] | "all";
};

export type VisitItem = {
  service: Service;
  /** Profesional preferido por el cliente (opcional). */
  professionalId?: string;
};

export type Segment = {
  serviceId: string;
  professionalIds: string[];
  start: Date;
  end: Date;
};

export type Slot = {
  time: string;
  start: Date;
  end: Date;
  segments: Segment[];
};

export type DayAvailability = {
  date: string;
  closed?: "fin-de-semana" | "festivo" | "cerrado" | "fuera-de-rango";
  slots: Slot[];
};

export type ScheduleRules = Omit<typeof SCHEDULE, "minNoticeHours" | "maxDaysAhead"> & { minNoticeHours: number; maxDaysAhead: number };

export function visitDuration(items: VisitItem[]): number {
  return items.reduce((sum, i) => sum + i.service.durationMin, 0);
}

/** Última hora de inicio en línea según la duración: los paquetes largos empiezan antes. */
export function latestStart(durationMin: number, rules: ScheduleRules = SCHEDULE): string {
  return minutesToTime(
    Math.min(timeToMinutes(rules.lastStartTime), timeToMinutes(rules.latestEndTime) - durationMin),
  );
}

/** Motivo por el que un día no admite reservas, o `undefined` si está abierto. */
export function closedReason(
  date: string,
  now: Date,
  rules: ScheduleRules = SCHEDULE,
): DayAvailability["closed"] {
  const today = localDate(now);
  const ahead = daysBetween(today, date);
  if (ahead < 0 || ahead > rules.maxDaysAhead) return "fuera-de-rango";
  if (!(rules.workingDays as readonly number[]).includes(isoWeekday(date))) return "fin-de-semana";
  if (rules.closeOnHolidays && isColombianHoliday(date)) return "festivo";
  if (rules.extraClosedDates.includes(date)) return "cerrado";
  return undefined;
}

function overlaps(block: BusyBlock, start: Date, end: Date, bufferMin: number): boolean {
  return (
    block.start.getTime() < addMinutes(end, bufferMin).getTime() &&
    addMinutes(block.end, bufferMin).getTime() > start.getTime()
  );
}

function isFree(proId: string, start: Date, end: Date, busy: BusyBlock[], bufferMin: number) {
  return !busy.some(
    (b) =>
      (b.professionals === "all" || b.professionals.includes(proId)) &&
      overlaps(b, start, end, bufferMin),
  );
}

/** Minutos ya agendados por profesional en el día, para repartir la carga. */
function loadByProfessional(busy: BusyBlock[]): Map<string, number> {
  const load = new Map<string, number>();
  for (const b of busy) {
    if (b.professionals === "all") continue;
    const min = (b.end.getTime() - b.start.getTime()) / 60_000;
    for (const p of b.professionals) load.set(p, (load.get(p) ?? 0) + min);
  }
  return load;
}

/**
 * Intenta asignar profesionales a cada tramo de la visita comenzando en `start`.
 * Devuelve los tramos o `null` si no hay combinación posible.
 */
export function assignVisit(
  items: VisitItem[],
  start: Date,
  busy: BusyBlock[],
  rules: ScheduleRules = SCHEDULE,
  team: Professional[] = PROFESSIONALS,
): Segment[] | null {
  const load = loadByProfessional(busy);
  const segments: Segment[] = [];
  const usedInVisit = new Set<string>();
  let cursor = start;

  for (const item of items) {
    const { service } = item;
    const segStart = cursor;
    const segEnd = addMinutes(segStart, service.durationMin);
    const qualified = team.filter((p) => p.skills.includes(service.skill));

    if (item.professionalId && !qualified.some((p) => p.id === item.professionalId)) return null;

    const free = qualified.filter((p) => isFree(p.id, segStart, segEnd, busy, rules.bufferMin));
    // Orden de preferencia: el elegido por el cliente, luego quien ya atiende en esta
    // visita (continuidad), luego quien tenga menos carga en el día.
    free.sort((a, b) => {
      const score = (p: Professional) =>
        (p.id === item.professionalId ? -1e6 : 0) +
        (usedInVisit.has(p.id) ? -1e4 : 0) +
        (load.get(p.id) ?? 0);
      return score(a) - score(b);
    });

    if (item.professionalId && free[0]?.id !== item.professionalId) return null;
    // Si el equipo en línea no alcanza (rituales en pareja), se aparta a quienes hay
    // y el spa confirma la solicitud.
    const needed = Math.min(service.professionalsRequired, qualified.length);
    if (!needed || free.length < needed) return null;

    const chosen = free.slice(0, needed).map((p) => p.id);
    chosen.forEach((id) => usedInVisit.add(id));
    segments.push({ serviceId: service.id, professionalIds: chosen, start: segStart, end: segEnd });
    cursor = segEnd;
  }
  return segments;
}

/** Horarios disponibles para una visita en un día concreto. */
export function daySlots(
  date: string,
  items: VisitItem[],
  busy: BusyBlock[],
  now: Date,
  rules: ScheduleRules = SCHEDULE,
  team: Professional[] = PROFESSIONALS,
): DayAvailability {
  const closed = closedReason(date, now, rules);
  if (closed || items.length === 0) return { date, closed, slots: [] };

  // Algunos servicios (p. ej. en pareja) piden más antelación que la regla general.
  const noticeHours = Math.max(rules.minNoticeHours, ...items.map((i) => i.service.minNoticeHours ?? 0));
  const earliest = addMinutes(now, noticeHours * 60);
  const duration = visitDuration(items);
  const slots: Slot[] = [];

  for (
    let min = timeToMinutes(rules.openTime);
    min <= timeToMinutes(latestStart(duration, rules));
    min += rules.slotStepMin
  ) {
    const time = minutesToTime(min);
    const start = toInstant(date, time);
    if (start < earliest) continue;
    const segments = assignVisit(items, start, busy, rules, team);
    if (segments) slots.push({ time, start, end: addMinutes(start, duration), segments });
  }
  return { date, slots };
}

export function rangeSlots(
  from: string,
  to: string,
  items: VisitItem[],
  busy: BusyBlock[],
  now: Date,
  rules: ScheduleRules = SCHEDULE,
): DayAvailability[] {
  const days: DayAvailability[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    days.push(daySlots(d, items, busy, now, rules));
  }
  return days;
}
