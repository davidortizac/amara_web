/**
 * Calendario local para desarrollo y demos sin credenciales.
 * Guarda los eventos en .data/mock-calendar.json (o solo en memoria si el
 * sistema de archivos es de solo lectura, como en Vercel).
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { BookingMeta, CalendarEvent, CalendarProvider, EventInput } from "./types";

type Stored = Omit<CalendarEvent, "start" | "end"> & { start: string; end: string };

const FILE = path.join(process.cwd(), ".data", "mock-calendar.json");
const memory: { events: Stored[] | null } = { events: null };

async function load(): Promise<Stored[]> {
  if (memory.events) return memory.events;
  try {
    memory.events = JSON.parse(await fs.readFile(FILE, "utf8")) as Stored[];
  } catch {
    memory.events = [];
  }
  return memory.events;
}

async function save(events: Stored[]) {
  memory.events = events;
  try {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(events, null, 2));
  } catch {
    // Sistema de archivos de solo lectura: se conserva en memoria.
  }
}

const revive = (e: Stored): CalendarEvent => ({ ...e, start: new Date(e.start), end: new Date(e.end) });

export class MockCalendarProvider implements CalendarProvider {
  readonly name = "mock" as const;

  async listEvents(start: Date, end: Date, calendarId?: string): Promise<CalendarEvent[]> {
    if (calendarId) return [];
    return (await load())
      .map(revive)
      .filter((e) => e.start < end && e.end > start);
  }

  private toStored(id: string, input: EventInput): Stored {
    return {
      id,
      start: input.start.toISOString(),
      end: input.end.toISOString(),
      allDay: false,
      free: false,
      summary: input.summary,
      booking: input.meta,
    };
  }

  async createEvent(input: EventInput): Promise<CalendarEvent> {
    const events = await load();
    const stored = this.toStored(randomUUID(), input);
    await save([...events, stored]);
    console.info(`[mock-calendar] creado ${input.meta.code} ${input.start.toISOString()}`);
    return revive(stored);
  }

  async updateEvent(id: string, input: EventInput): Promise<CalendarEvent> {
    const events = await load();
    const stored = this.toStored(id, input);
    await save(events.map((e) => (e.id === id ? stored : e)));
    return revive(stored);
  }

  async setMeta(id: string, meta: BookingMeta): Promise<void> {
    await save((await load()).map((e) => (e.id === id ? { ...e, booking: meta } : e)));
  }

  async createNotice(title: string): Promise<void> {
    console.info(`[mock-calendar] aviso al spa: ${title}`);
  }

  async cancelEvent(id: string): Promise<void> {
    await save((await load()).filter((e) => e.id !== id));
  }

  async findByCode(code: string): Promise<CalendarEvent | null> {
    const found = (await load()).find((e) => e.booking?.code === code);
    return found ? revive(found) : null;
  }
}
