import { BUSINESS } from "@/content/business";

/** Desfase de Colombia en minutos (UTC-5, sin horario de verano). */
const OFFSET = BUSINESS.utcOffset;
const OFFSET_MIN = (() => {
  const sign = OFFSET.startsWith("-") ? -1 : 1;
  const [h, m] = OFFSET.slice(1).split(":").map(Number);
  return sign * (h * 60 + m);
})();

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Fecha local (YYYY-MM-DD) de un instante. */
export function localDate(d: Date): string {
  return new Date(d.getTime() + OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

/** Hora local (HH:mm) de un instante. */
export function localTime(d: Date): string {
  return new Date(d.getTime() + OFFSET_MIN * 60_000).toISOString().slice(11, 16);
}

/** Instante correspondiente a una fecha y hora locales. */
export function toInstant(date: string, time = "00:00"): Date {
  return new Date(`${date}T${time}:00${OFFSET}`);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addMinutes(d: Date, min: number): Date {
  return new Date(d.getTime() + min * 60_000);
}

/** Día ISO de la semana: 1 = lunes ... 7 = domingo. */
export function isoWeekday(date: string): number {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

const tz = BUSINESS.timezone;

/** "Martes, 29 de septiembre de 2026" (solo la primera letra en mayúscula). */
export function formatLongDate(date: string): string {
  const text = new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: tz,
  }).format(toInstant(date, "12:00"));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatTime12(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "p. m." : "a. m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return h === 1 ? "1 hora" : `${h} horas`;
  return `${h} h ${m} min`;
}
