import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { REMINDERS } from "@/content/business";
import { viewOf } from "./bookings";
import { calendar, type BookingMeta, type CalendarEvent } from "./calendar";
import { addDays, addMinutes, localDate, toInstant } from "./time";
import { mailEnabled, sendBookingMail } from "./mail";

/**
 * Recordatorios de cita por correo: el día anterior y dos horas antes. Una tarea
 * programada revisa la agenda cada 15 minutos. La clave de cada envío incluye la hora
 * de la cita: no se repite, y si la cita se mueve se recuerda la nueva hora.
 */
export type ReminderKind = "dia-antes" | "dos-horas";
export type ReminderState = "enviando" | "enviado" | "reintentar" | "fallo";
export type ReminderInfo = { tipo: ReminderKind; estado: ReminderState; detalle: string | null };
type Due = { tipo: ReminderKind; event: CalendarEvent; meta: BookingMeta };

const MAX_TRIES = 4;
const KEEP_DAYS = 60;

/** Recordatorios que corresponden a este momento (sin mirar cuáles ya salieron). */
export function dueReminders(events: CalendarEvent[], now: Date): Due[] {
  const today = localDate(now);
  return events.flatMap((event): Due[] => {
    const meta = event.booking;
    // Una solicitud sin confirmar todavía no es una cita.
    if (!meta || meta.sol || event.start <= now) return [];
    if (now >= addMinutes(event.start, -REMINDERS.hoursBefore * 60)) {
      return now < addMinutes(event.start, -REMINDERS.lastMinutes) ? [{ tipo: "dos-horas", event, meta }] : [];
    }
    const rested = addMinutes(new Date(meta.c), REMINDERS.afterBookingHours * 60) <= now;
    const inWindow = now >= toInstant(today, REMINDERS.dayBeforeFrom) && now < toInstant(today, REMINDERS.dayBeforeUntil);
    return localDate(event.start) === addDays(today, 1) && inWindow && rested ? [{ tipo: "dia-antes", event, meta }] : [];
  });
}

const keyOf = (tipo: ReminderKind, code: string, start: Date) => `${code}|${tipo}|${start.toISOString()}`;

/* ------------------------------------------------------------------ */
/* Registro de envíos (D1; en desarrollo y pruebas, memoria)           */
/* ------------------------------------------------------------------ */

type Row = { clave: string; estado: ReminderState; detalle: string | null; intentos: number };
const memory = new Map<string, Row>();
let ready: Promise<unknown> | undefined;

function database(): D1Database | undefined {
  try {
    return getCloudflareContext().env.USAGE_DB;
  } catch {
    if (process.env.NODE_ENV === "production") throw new Error("Falta el binding USAGE_DB");
    return undefined;
  }
}

function prepare(db: D1Database) {
  ready ??= db
    .batch([
      db.prepare("CREATE TABLE IF NOT EXISTS recordatorios (clave TEXT PRIMARY KEY, estado TEXT NOT NULL, detalle TEXT, intentos INTEGER NOT NULL, fecha TEXT NOT NULL)"),
      db.prepare("DELETE FROM recordatorios WHERE fecha < ?").bind(addMinutes(new Date(), -KEEP_DAYS * 1440).toISOString()),
    ])
    .catch((err) => {
      ready = undefined;
      throw err;
    });
  return ready;
}

/** Aparta el envío de forma atómica: solo una ejecución puede enviarlo. Devuelve el número de intento, o 0. */
async function claim(clave: string): Promise<number> {
  const db = database();
  if (!db) {
    const row = memory.get(clave);
    if (row && (row.estado !== "reintentar" || row.intentos >= MAX_TRIES)) return 0;
    memory.set(clave, { clave, estado: "enviando", detalle: null, intentos: (row?.intentos ?? 0) + 1 });
    return memory.get(clave)!.intentos;
  }
  await prepare(db);
  const row = await db
    .prepare(
      "INSERT INTO recordatorios (clave, estado, intentos, fecha) VALUES (?1, 'enviando', 1, ?2) ON CONFLICT (clave) DO UPDATE SET estado = 'enviando', intentos = intentos + 1 WHERE estado = 'reintentar' AND intentos < ?3 RETURNING intentos",
    )
    .bind(clave, new Date().toISOString(), MAX_TRIES)
    .first<{ intentos: number }>();
  return row?.intentos ?? 0;
}

async function settle(clave: string, estado: ReminderState, detalle: string | null) {
  const db = database();
  if (!db) memory.set(clave, { ...memory.get(clave)!, estado, detalle });
  else await db.prepare("UPDATE recordatorios SET estado = ?, detalle = ? WHERE clave = ?").bind(estado, detalle, clave).run();
}

/** Estado de los recordatorios de las citas indicadas, para el panel. */
export async function remindersFor(bookings: { code: string; start: Date }[]): Promise<Record<string, ReminderInfo[]>> {
  const out: Record<string, ReminderInfo[]> = {};
  if (!bookings.length) return out;
  const keys = bookings.flatMap((b) => (["dia-antes", "dos-horas"] as const).map((tipo) => ({ tipo, code: b.code, clave: keyOf(tipo, b.code, b.start) })));
  const db = database();
  let rows: Row[];
  if (!db) rows = keys.flatMap((k) => memory.get(k.clave) ?? []);
  else {
    await prepare(db);
    const marks = bookings.map(() => "clave LIKE ?").join(" OR ");
    rows = (await db.prepare(`SELECT clave, estado, detalle, intentos FROM recordatorios WHERE ${marks}`).bind(...bookings.map((b) => `${b.code}|%`)).all<Row>()).results;
  }
  for (const k of keys) {
    const row = rows.find((r) => r.clave === k.clave);
    if (row) (out[k.code] ??= []).push({ tipo: k.tipo, estado: row.estado, detalle: row.detalle });
  }
  return out;
}

/* ------------------------------------------------------------------ */

export async function runReminders(origin: string, now = new Date()): Promise<{ activo: boolean; enviados: number; fallidos: number }> {
  const result = { activo: mailEnabled(), enviados: 0, fallidos: 0 };
  if (!result.activo) return result;
  const events = await calendar().listEvents(now, toInstant(addDays(localDate(now), 2)));
  for (const due of dueReminders(events, now)) {
    const clave = keyOf(due.tipo, due.meta.code, due.event.start);
    const attempt = await claim(clave);
    if (!attempt) continue;
    const ok = await sendBookingMail(due.tipo, viewOf(due.event, due.meta), origin);
    result[ok ? "enviados" : "fallidos"]++;
    await settle(clave, ok ? "enviado" : attempt < MAX_TRIES ? "reintentar" : "fallo", ok ? null : "El correo no salió");
  }
  return result;
}
