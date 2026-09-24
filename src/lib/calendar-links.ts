/** Enlaces "Agregar a mi calendario" (Google y archivo .ics) generados en el navegador. */
import { BUSINESS } from "@/content/business";
import { toInstant } from "./time";

type EventLike = { title: string; date: string; time: string; endTime: string; details: string };

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function googleCalendarUrl(e: EventLike): string {
  const qs = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${stamp(toInstant(e.date, e.time))}/${stamp(toInstant(e.date, e.endTime))}`,
    details: e.details,
    location: BUSINESS.address,
    ctz: BUSINESS.timezone,
  });
  return `https://calendar.google.com/calendar/render?${qs}`;
}

export function icsContent(e: EventLike & { uid: string }): string {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (c) => `\\${c}`);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AMARA Spa//Reservas//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.uid}@amara`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(toInstant(e.date, e.time))}`,
    `DTEND:${stamp(toInstant(e.date, e.endTime))}`,
    `SUMMARY:${esc(e.title)}`,
    `DESCRIPTION:${esc(e.details)}`,
    `LOCATION:${esc(BUSINESS.address)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Tu experiencia AMARA es en 2 horas",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadIcs(e: EventLike & { uid: string }) {
  const blob = new Blob([icsContent(e)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "reserva-amara.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
