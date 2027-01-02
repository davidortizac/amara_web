import "server-only";
import { randomInt } from "node:crypto";
import { getPlan, PLAN_TERMS, planContents, planFirstService } from "@/content/plans";
import { BUSINESS, POLICIES, SCHEDULE } from "@/content/business";
import { BOOKABLE_TEAM, getProfessional, instantBooking, PROFESSIONALS, professionalsFor } from "@/content/professionals";
import { getService } from "@/content/services";
import { calendar, type Attendance, type BookingMeta, type CalendarEvent } from "./calendar";
import { mailEnabled, sendBookingMail } from "./mail";
import { record } from "./novedades";
import { planQuote, quote, formatCOP, type Quote } from "./pricing";
import { safeEqual, sign } from "./signing";
import {
  daySlots,
  latestStart,
  rangeSlots,
  visitDuration,
  type BusyBlock,
  type DayAvailability,
  type ScheduleRules,
  type Segment,
  type Slot,
  type VisitItem,
} from "./scheduling";
import {
  addDays,
  addMinutes,
  DATE_RE,
  daysBetween,
  formatLongDate,
  formatTime12,
  localDate,
  localTime,
  TIME_RE,
  toInstant,
} from "./time";

export class BookingError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "BookingError";
  }
}

export type ItemRequest = { serviceId: string; professionalId?: string | null };

/* ------------------------------------------------------------------ */
/* Validación                                                          */
/* ------------------------------------------------------------------ */

export function toVisitItems(items: ItemRequest[]): VisitItem[] {
  if (!Array.isArray(items) || items.length === 0) throw new BookingError("Elige al menos un servicio.");
  if (items.length > 4) throw new BookingError("Puedes combinar hasta 4 servicios por visita.");
  const seen = new Set<string>();
  const out: VisitItem[] = [];
  for (const it of items) {
    if (!it || typeof it.serviceId !== "string") throw new BookingError("Servicio inválido.");
    const service = getService(it.serviceId);
    if (!service) throw new BookingError(`Servicio desconocido: ${it.serviceId}`);
    if (!professionalsFor(service.skill).length) {
      throw new BookingError(`${service.name} no está disponible para reservar en este momento.`);
    }
    if (seen.has(service.id)) continue;
    seen.add(service.id);
    let professionalId: string | undefined;
    if (it.professionalId) {
      const pro = getProfessional(it.professionalId);
      if (!pro || !pro.skills.includes(service.skill)) {
        throw new BookingError(`El profesional elegido no realiza ${service.shortName}.`);
      }
      professionalId = pro.id;
    }
    out.push({ service, professionalId });
  }
  if (visitDuration(out) > SCHEDULE.maxVisitMin) {
    throw new BookingError(
      `La visita supera la duración máxima de ${SCHEDULE.maxVisitMin / 60} horas. Divide tu paquete en dos citas.`,
    );
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Ocupación del calendario                                            */
/* ------------------------------------------------------------------ */

function bookingSegments(ev: CalendarEvent): { professionals: string[]; start: Date; end: Date }[] {
  const meta = ev.booking!;
  return meta.items.map((it) => {
    const service = getService(it.s);
    const start = addMinutes(ev.start, it.o);
    // Si el servicio ya no existe en el catálogo, se bloquea hasta el final del evento.
    const end = service ? addMinutes(start, service.durationMin) : ev.end;
    return { professionals: it.p, start, end };
  });
}

export function busyFromEvents(events: CalendarEvent[], proId?: string): BusyBlock[] {
  const blocks: BusyBlock[] = [];
  for (const ev of events) {
    if (ev.free) continue;
    if (proId) {
      blocks.push({ start: ev.start, end: ev.end, professionals: [proId] });
    } else if (ev.booking) {
      for (const seg of bookingSegments(ev)) blocks.push(seg);
    } else {
      // Evento propio del propietario (reunión, vacaciones, cierre): bloquea todo el spa.
      blocks.push({ start: ev.start, end: ev.end, professionals: "all" });
    }
  }
  return blocks;
}

async function loadBusy(from: string, to: string, excludeEventId?: string) {
  const start = toInstant(from, "00:00");
  const end = toInstant(addDays(to, 1), "00:00");
  const cal = calendar();
  const [main, ...perPro] = await Promise.all([
    cal.listEvents(start, end),
    ...PROFESSIONALS.filter((p) => p.calendarId).map(async (p) => ({
      id: p.id,
      events: await cal.listEvents(start, end, p.calendarId),
    })),
  ]);
  const events = (main as CalendarEvent[]).filter((e) => e.id !== excludeEventId);
  const busy = busyFromEvents(events);
  for (const { id, events: proEvents } of perPro as { id: string; events: CalendarEvent[] }[]) {
    busy.push(...busyFromEvents(proEvents.filter((e) => e.id !== excludeEventId), id));
  }
  return { busy, events };
}

/* ------------------------------------------------------------------ */
/* Disponibilidad                                                      */
/* ------------------------------------------------------------------ */

export type PublicSlot = { time: string; end: string };
export type PublicDay = { date: string; closed?: DayAvailability["closed"]; slots: PublicSlot[] };

export async function getAvailability(
  from: string,
  to: string,
  items: ItemRequest[],
  opts: { excludeCode?: string; auth?: BookingAuth } = {},
): Promise<PublicDay[]> {
  if (!DATE_RE.test(from) || !DATE_RE.test(to)) throw new BookingError("Fechas inválidas.");
  if (daysBetween(from, to) < 0 || daysBetween(from, to) > 42) throw new BookingError("Rango de fechas inválido.");
  const visit = toVisitItems(items);

  let excludeEventId: string | undefined;
  if (opts.excludeCode && opts.auth) {
    excludeEventId = (await findAuthorized(opts.excludeCode, opts.auth)).event.id;
  }

  const { busy } = await loadBusy(from, to, excludeEventId);
  return rangeSlots(from, to, visit, busy, new Date()).map((d) => ({
    date: d.date,
    closed: d.closed,
    slots: d.slots.map((s) => ({ time: s.time, end: localTime(s.end) })),
  }));
}

/* ------------------------------------------------------------------ */
/* Códigos y enlaces de gestión                                        */
/* ------------------------------------------------------------------ */

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newCode(): string {
  let code = "";
  for (let i = 0; i < 8; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

export function normalizeCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function formatCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export function manageToken(code: string): string {
  return sign(`manage:${code}`);
}

export function manageUrl(origin: string, code: string): string {
  return `${origin}/mis-reservas?codigo=${code}&t=${manageToken(code)}`;
}

export type BookingAuth = { email?: string; token?: string };

/** Nombres cortos de los servicios de una reserva, para avisos e historial. */
export function serviceNames(meta: BookingMeta): string {
  const plan = getPlan(meta.plan);
  return meta.items.map((i) => getService(i.s)?.shortName ?? i.s).join(" + ") + (plan ? ` (plan ${plan.name}, 1.ª sesión)` : "");
}

async function findAuthorized(rawCode: string, auth: BookingAuth) {
  if (typeof rawCode !== "string") throw new BookingError("Código de reserva inválido.", 404);
  if ((auth.email && typeof auth.email !== "string") || (auth.token && typeof auth.token !== "string")) {
    throw new BookingError("Solicitud inválida.");
  }
  const code = normalizeCode(rawCode);
  if (code.length !== 8) throw new BookingError("Código de reserva inválido.", 404);
  const tokenOk = auth.token ? safeEqual(auth.token, manageToken(code)) : false;
  const event = await calendar().findByCode(code);
  const emailOk =
    !!auth.email && !!event?.booking && event.booking.email.toLowerCase() === auth.email.trim().toLowerCase();
  if (!event?.booking || !(tokenOk || emailOk)) {
    throw new BookingError("No encontramos una reserva con esos datos.", 404);
  }
  return { event, meta: event.booking };
}

/* ------------------------------------------------------------------ */
/* Vista pública de una reserva                                        */
/* ------------------------------------------------------------------ */

export type BookingView = {
  code: string;
  codeDisplay: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  dateLabel: string;
  time: string;
  endTime: string;
  durationMin: number;
  items: {
    serviceId: string;
    name: string;
    time: string;
    endTime: string;
    professionals: string[];
    professionalIds: string[];
    preferredId?: string;
  }[];
  quote: Quote;
  /** Plan del que esta cita es la primera sesión. */
  plan?: { id: string; name: string; contents: string; terms: string };
  /** Solicitud que el spa todavía no confirma (rituales en pareja). */
  pending: boolean;
  canModify: boolean;
  changeDeadline: string;
  manageToken: string;
};

function quoteOf(meta: BookingMeta): Quote {
  const plan = getPlan(meta.plan);
  return plan ? planQuote(plan) : quote(meta.items.map((i) => i.s));
}

function toView(event: CalendarEvent, meta: BookingMeta): BookingView {
  const date = localDate(event.start);
  const deadline = addMinutes(event.start, -SCHEDULE.changeDeadlineHours * 60);
  const plan = getPlan(meta.plan);
  return {
    code: meta.code,
    codeDisplay: formatCode(meta.code),
    name: meta.name,
    email: meta.email,
    phone: meta.phone,
    date,
    dateLabel: formatLongDate(date),
    time: localTime(event.start),
    endTime: localTime(event.end),
    durationMin: Math.round((event.end.getTime() - event.start.getTime()) / 60_000),
    items: meta.items.map((it) => {
      const service = getService(it.s);
      const start = addMinutes(event.start, it.o);
      return {
        serviceId: it.s,
        name: service?.name ?? it.s,
        time: localTime(start),
        endTime: localTime(addMinutes(start, service?.durationMin ?? 0)),
        professionals: it.p.map((p) => getProfessional(p)?.name ?? p),
        professionalIds: it.p,
        preferredId: meta.pref?.[it.s],
      };
    }),
    quote: quoteOf(meta),
    plan: plan && { id: plan.id, name: plan.name, contents: planContents(plan), terms: PLAN_TERMS[plan.category] },
    pending: meta.sol === 1,
    canModify: new Date() < deadline,
    changeDeadline: deadline.toISOString(),
    manageToken: manageToken(meta.code),
  };
}

/** Datos de una cita de la agenda, para los recordatorios. */
export const viewOf = (event: CalendarEvent, meta: BookingMeta) => toView(event, meta);

/* ------------------------------------------------------------------ */
/* Evento de calendario                                                */
/* ------------------------------------------------------------------ */

function eventContent(meta: BookingMeta, start: Date, origin: string) {
  const notes = meta.n;
  const q = quoteOf(meta);
  const lines = meta.items.map((it) => {
    const s = getService(it.s)!;
    const t = localTime(addMinutes(start, it.o));
    const pros = it.p.map((p) => getProfessional(p)?.name ?? p).join(" y ");
    return `• ${formatTime12(t)} — ${s.name} (${s.durationMin} min) con ${pros}`;
  });
  const prep = [...new Set(meta.items.flatMap((it) => getService(it.s)?.preparation ?? []))].slice(0, 5);
  const link = manageUrl(origin, meta.code);

  const summary = `${meta.sol ? "Por confirmar · " : ""}AMARA · ${serviceNames(meta)} — ${meta.name}`;
  const text = [
    `Reserva AMARA ${formatCode(meta.code)}`,
    "",
    ...lines,
    "",
    meta.plan ? `Plan: ${getPlan(meta.plan)?.name ?? meta.plan} (1.ª sesión)` : "",
    `Inversión: ${formatCOP(q.total)}${q.discount ? ` (incluye descuento de paquete ${q.discountPercent}%)` : ""}`,
    "",
    `Cliente: ${meta.name}`,
    `Teléfono: ${meta.phone}`,
    `Correo: ${meta.email}`,
    notes ? `Notas: ${notes}` : "",
    "",
    "Para tu preparación:",
    ...prep.map((p) => `• ${p}`),
    "",
    `Gestiona tu reserva: ${link}`,
    POLICIES.cancellation,
    "",
    BUSINESS.address,
  ]
    .filter((l, i, arr) => !(l === "" && arr[i - 1] === ""))
    .join("\n");

  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const html = text
    .split("\n")
    .map((l) => (l.startsWith("Gestiona tu reserva: ") ? `Gestiona tu reserva: <a href="${esc(link)}">${esc(link)}</a>` : esc(l)))
    .join("<br>");

  return { summary, text, html };
}

/* ------------------------------------------------------------------ */
/* Crear                                                               */
/* ------------------------------------------------------------------ */

export type CreateBookingInput = {
  items: ItemRequest[];
  /** Id del plan, si la visita es su primera sesión. */
  plan?: string;
  date: string;
  time: string;
  name: string;
  email: string;
  phone: string;
  notes?: string;
  /** Autorización expresa para tratar datos de salud incluidos en las notas (Ley 1581). */
  healthConsent?: boolean;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateContact(input: { name: string; email: string; phone: string; notes?: string; healthConsent?: boolean }) {
  const name = String(input.name ?? "").trim().replace(/\s+/g, " ");
  const email = String(input.email ?? "").trim().toLowerCase();
  const phone = String(input.phone ?? "").trim();
  // Sin autorización expresa, las notas (posibles datos de salud) no se guardan.
  const notes = input.healthConsent === true ? String(input.notes ?? "").trim().replace(/\s+/g, " ").slice(0, 200) : "";
  if (name.length < 3 || name.length > 80) throw new BookingError("Escribe tu nombre completo.");
  if (!EMAIL_RE.test(email) || email.length > 120) throw new BookingError("Escribe un correo válido.");
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) throw new BookingError("Escribe un número de celular válido.");
  return { name, email, phone: phone.slice(0, 30), notes };
}

function segmentsToMeta(start: Date, segments: Segment[]) {
  return segments.map((s) => ({
    s: s.serviceId,
    p: s.professionalIds,
    o: Math.round((s.start.getTime() - start.getTime()) / 60_000),
  }));
}

function preferences(visit: VisitItem[]) {
  const pref: Record<string, string> = {};
  for (const v of visit) if (v.professionalId) pref[v.service.id] = v.professionalId;
  return Object.keys(pref).length ? pref : undefined;
}

async function pickSlot(visit: VisitItem[], date: string, time: string, excludeEventId?: string, rules: ScheduleRules = SCHEDULE) {
  if (!DATE_RE.test(date) || !TIME_RE.test(time)) throw new BookingError("Fecha u hora inválidas.");
  const { busy } = await loadBusy(date, date, excludeEventId);
  const day = daySlots(date, visit, busy, new Date(), rules);
  if (day.closed) {
    throw new BookingError(
      day.closed === "fuera-de-rango"
        ? `Puedes reservar con mínimo ${rules.minNoticeHours} horas de antelación y hasta ${rules.maxDaysAhead} días en adelante.`
        : "Ese día no atendemos. Nuestro horario es de lunes a viernes, sin festivos.",
    );
  }
  const last = latestStart(visitDuration(visit));
  if (time > last && time <= SCHEDULE.lastStartTime) {
    throw new BookingError(
      `Por su duración, esta visita se reserva en línea hasta las ${formatTime12(last)}. Para empezar más tarde, escríbenos por WhatsApp (${BUSINESS.phoneDisplay}) y revisamos la disponibilidad.`,
    );
  }
  const slot = day.slots.find((s) => s.time === time);
  if (!slot) {
    throw new BookingError("Ese horario acaba de ocuparse. Por favor elige otro.", 409);
  }
  return slot;
}

/**
 * Tras escribir en el calendario se vuelve a leer el día: si otra reserva
 * creada antes ocupa a los mismos profesionales, la nuestra se revierte.
 */
async function hasConflict(eventId: string, meta: BookingMeta, start: Date) {
  const date = localDate(start);
  const { events } = await loadBusy(date, date);
  const mine = events.find((e) => e.id === eventId);
  if (!mine) return false;
  const mySegs = bookingSegments(mine);
  const buffer = SCHEDULE.bufferMin * 60_000;
  for (const ev of events) {
    if (ev.id === eventId || ev.free) continue;
    const earlier = !ev.booking || ev.booking.c < meta.c || (ev.booking.c === meta.c && ev.booking.code < meta.code);
    if (!earlier) continue;
    const theirs = ev.booking
      ? bookingSegments(ev)
      : [{ professionals: PROFESSIONALS.map((p) => p.id), start: ev.start, end: ev.end }];
    for (const a of mySegs)
      for (const b of theirs)
        if (
          a.professionals.some((p) => b.professionals.includes(p)) &&
          a.start.getTime() < b.end.getTime() + buffer &&
          b.start.getTime() < a.end.getTime() + buffer
        )
          return true;
  }
  return false;
}

/** Invitado del evento: solo cuando los correos los envía el propio calendario. */
function guestOf(meta: BookingMeta) {
  return meta.m ? undefined : { email: meta.email, name: meta.name };
}

/**
 * Envía el correo de AMARA. Si falla, agrega al cliente como invitado para que
 * el calendario le mande su invitación: nadie se queda sin confirmación.
 */
async function notifyOrInvite(tipo: "confirmacion" | "cambio", event: CalendarEvent, meta: BookingMeta, origin: string) {
  const kind = meta.sol ? "solicitud" : tipo;
  if (!meta.m || (await sendBookingMail(kind, toView(event, meta), origin))) return;
  const invited: BookingMeta = { ...meta, m: undefined };
  const content = eventContent(invited, event.start, origin);
  await calendar()
    .updateEvent(event.id, {
      summary: content.summary,
      descriptionText: content.text,
      descriptionHtml: content.html,
      start: event.start,
      end: event.end,
      attendee: guestOf(invited),
      meta: invited,
    })
    .catch((err) => console.error("[correo] tampoco se pudo invitar desde el calendario:", err instanceof Error ? err.message : err));
}

export async function createBooking(input: CreateBookingInput, origin: string): Promise<BookingView> {
  const visit = toVisitItems(input.items);
  const plan = input.plan ? getPlan(input.plan) : undefined;
  if (input.plan && (!plan || visit.length !== 1 || visit[0].service.id !== planFirstService(plan))) {
    throw new BookingError("Ese plan no está disponible. Elígelo de nuevo.");
  }
  const contact = validateContact(input);
  const slot = await pickSlot(visit, input.date, input.time);

  const meta: BookingMeta = {
    code: newCode(),
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    items: segmentsToMeta(slot.start, slot.segments),
    pref: preferences(visit),
    n: contact.notes ? contact.notes.slice(0, 200) : undefined,
    c: new Date().toISOString(),
    ...(mailEnabled() && { m: 1 as const }),
    ...(plan && { plan: plan.id }),
    ...(visit.some((v) => !instantBooking(v.service)) && { sol: 1 as const }),
  };
  const content = eventContent(meta, slot.start, origin);
  const cal = calendar();
  const event = await cal.createEvent({
    summary: content.summary,
    descriptionText: content.text,
    descriptionHtml: content.html,
    start: slot.start,
    end: slot.end,
    attendee: guestOf(meta),
    meta,
  });

  if (await hasConflict(event.id, meta, slot.start)) {
    await cal.cancelEvent(event.id, "Horario no disponible").catch(() => undefined);
    throw new BookingError("Ese horario acaba de ocuparse. Por favor elige otro.", 409);
  }
  await notifyOrInvite("confirmacion", event, meta, origin);
  await record({ tipo: "reserva", origen: "cliente", meta, servicios: serviceNames(meta), cita: event.start, total: formatCOP(quoteOf(meta).total) });
  return toView(event, meta);
}

/* ------------------------------------------------------------------ */
/* Consultar, cancelar y reprogramar                                   */
/* ------------------------------------------------------------------ */

export async function getBooking(code: string, auth: BookingAuth): Promise<BookingView> {
  const { event, meta } = await findAuthorized(code, auth);
  return toView(event, meta);
}

function assertModifiable(event: CalendarEvent) {
  const deadline = addMinutes(event.start, -SCHEDULE.changeDeadlineHours * 60);
  if (new Date() >= deadline) {
    throw new BookingError(
      `Los cambios en línea se permiten hasta ${SCHEDULE.changeDeadlineHours} horas antes. Escríbenos por WhatsApp y con gusto te ayudamos.`,
      403,
    );
  }
}

export async function cancelBooking(code: string, auth: BookingAuth, origin: string): Promise<void> {
  const { event, meta } = await findAuthorized(code, auth);
  assertModifiable(event);
  await calendar().cancelEvent(event.id, "Reserva cancelada por el cliente desde la web.");
  if (meta.m) await sendBookingMail("cancelacion", toView(event, meta), origin);
  await record({ tipo: "cancelacion", origen: "cliente", meta, servicios: serviceNames(meta), cita: event.start });
}

export async function rescheduleBooking(
  code: string,
  auth: BookingAuth,
  date: string,
  time: string,
  origin: string,
): Promise<BookingView> {
  const { event, meta } = await findAuthorized(code, auth);
  assertModifiable(event);
  const visit = toVisitItems(meta.items.map((i) => ({ serviceId: i.s, professionalId: meta.pref?.[i.s] })));
  const slot = await pickSlot(visit, date, time, event.id);
  const view = await moveEvent(event, meta, slot, origin);
  await record({ tipo: "cambio", origen: "cliente", meta, servicios: serviceNames(meta), cita: event.start, citaNueva: slot.start });
  return view;
}

/** Mueve la cita en el calendario y avisa al cliente. */
async function moveEvent(event: CalendarEvent, meta: BookingMeta, slot: Slot, origin: string): Promise<BookingView> {
  const updated: BookingMeta = { ...meta, items: segmentsToMeta(slot.start, slot.segments) };
  const content = eventContent(updated, slot.start, origin);
  const saved = await calendar().updateEvent(event.id, {
    summary: content.summary,
    descriptionText: content.text,
    descriptionHtml: content.html,
    start: slot.start,
    end: slot.end,
    attendee: guestOf(meta),
    meta: updated,
  });
  await notifyOrInvite("cambio", saved, updated, origin);
  return toView(saved, updated);
}

/* ------------------------------------------------------------------ */
/* Panel del spa (la sesión se verifica en la ruta, ver panel-auth.ts) */
/* ------------------------------------------------------------------ */

/** El spa puede mover citas el mismo día y con más margen que la web pública. */
const STAFF_RULES: ScheduleRules = { ...SCHEDULE, minNoticeHours: 0, maxDaysAhead: 90 };

export type PanelBooking = BookingView & { kind: "cita"; notes?: string; attendance?: Attendance; started: boolean };
export type PanelBlock = { kind: "bloqueo"; id: string; date: string; title: string; time: string; endTime: string; allDay: boolean };
export type PanelDay = { date: string; label: string; entries: (PanelBooking | PanelBlock)[] };

export async function getAgenda(from: string, days = 7): Promise<PanelDay[]> {
  if (!DATE_RE.test(from)) throw new BookingError("Fecha inválida.");
  const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
  const events = await calendar().listEvents(toInstant(from), toInstant(addDays(from, days)));
  events.sort((a, b) => a.start.getTime() - b.start.getTime());
  const now = new Date();
  return dates.map((date) => {
    const dayStart = toInstant(date);
    const dayEnd = toInstant(addDays(date, 1));
    return {
      date,
      label: formatLongDate(date),
      entries: events.flatMap((ev): (PanelBooking | PanelBlock)[] => {
        if (ev.start >= dayEnd || ev.end <= dayStart) return [];
        if (ev.booking) {
          if (localDate(ev.start) !== date) return [];
          return [{ kind: "cita", ...toView(ev, ev.booking), notes: ev.booking.n, attendance: ev.booking.st, started: ev.start <= now }];
        }
        // Los eventos "libres" (incluidos los avisos del sitio) no ocupan la agenda.
        if (ev.free) return [];
        const allDay = ev.allDay || (ev.start <= dayStart && ev.end >= dayEnd);
        return [{
          kind: "bloqueo",
          id: ev.id,
          date,
          title: ev.summary ?? "Ocupado",
          time: ev.start < dayStart ? "00:00" : localTime(ev.start),
          endTime: ev.end > dayEnd ? "23:59" : localTime(ev.end),
          allDay,
        }];
      }),
    };
  });
}

async function findForStaff(rawCode: unknown) {
  const code = typeof rawCode === "string" ? normalizeCode(rawCode) : "";
  const event = code.length === 8 ? await calendar().findByCode(code) : null;
  if (!event?.booking) throw new BookingError("Esa cita ya no está en la agenda. Actualiza la página.", 404);
  return { event, meta: event.booking };
}

/** Cancelar y mover solo aplica a citas que no han empezado; después se marca la asistencia. */
function assertUpcoming(event: CalendarEvent) {
  if (event.start <= new Date()) throw new BookingError("La cita ya empezó. Marca si la persona asistió o no.", 409);
}

function staffVisit(meta: BookingMeta): VisitItem[] {
  return meta.items.map((i) => {
    const service = getService(i.s);
    if (!service) throw new BookingError("Un servicio de esta cita ya no está en el catálogo. Muévela desde Google Calendar.");
    return { service: { ...service, minNoticeHours: 0 }, professionalId: meta.pref?.[i.s] };
  });
}

export async function staffSlots(code: unknown, date: string): Promise<PublicDay> {
  if (!DATE_RE.test(date)) throw new BookingError("Fecha inválida.");
  const { event, meta } = await findForStaff(code);
  const { busy } = await loadBusy(date, date, event.id);
  const day = daySlots(date, staffVisit(meta), busy, new Date(), STAFF_RULES);
  return { date, closed: day.closed, slots: day.slots.map((s) => ({ time: s.time, end: localTime(s.end) })) };
}

export async function staffCancel(code: unknown, reason: unknown, origin: string, por: string): Promise<{ emailed: boolean }> {
  const motivo = String(reason ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
  if (motivo.length < 3) throw new BookingError("Escribe el motivo de la cancelación.");
  const { event, meta } = await findForStaff(code);
  assertUpcoming(event);
  const message = [
    `Hola, ${meta.name}. Tuvimos que cancelar tu cita en AMARA del ${formatLongDate(localDate(event.start))} a las ${formatTime12(localTime(event.start))}`,
    `Motivo: ${motivo}`,
    `Puedes elegir otro horario en ${origin}/reservar o preguntarle a Alma, nuestra asistente, en la página.`,
    `Reserva ${formatCode(meta.code)}`,
  ].join("\n\n");
  await calendar().cancelEvent(event.id, motivo, message);
  const emailed = meta.m ? await sendBookingMail("cancelacion", toView(event, meta), origin, motivo) : true;
  await record({ tipo: "cancelacion", origen: "spa", meta, servicios: serviceNames(meta), cita: event.start, motivo, por });
  return { emailed };
}

export async function staffReschedule(code: unknown, date: string, time: string, origin: string, por: string): Promise<BookingView> {
  const { event, meta } = await findForStaff(code);
  assertUpcoming(event);
  const slot = await pickSlot(staffVisit(meta), String(date), String(time), event.id, STAFF_RULES);
  const view = await moveEvent(event, meta, slot, origin);
  await record({ tipo: "cambio", origen: "spa", meta, servicios: serviceNames(meta), cita: event.start, citaNueva: slot.start, por });
  return view;
}

export async function markAttendance(code: unknown, attendance: unknown, por: string): Promise<void> {
  if (attendance !== "asistio" && attendance !== "no-asistio") throw new BookingError("Solicitud inválida.");
  const { event, meta } = await findForStaff(code);
  if (event.start > new Date()) throw new BookingError("La asistencia se marca cuando la cita ya empezó.", 409);
  if (meta.st === attendance) return;
  await calendar().setMeta(event.id, { ...meta, st: attendance });
  await record({ tipo: attendance, origen: "spa", meta, servicios: serviceNames(meta), cita: event.start, por });
}

/** El spa acepta una solicitud: la cita queda en firme y la persona recibe la confirmación. */
export async function staffConfirm(code: unknown, origin: string, por: string): Promise<void> {
  const { event, meta } = await findForStaff(code);
  if (!meta.sol) return;
  assertUpcoming(event);
  const confirmed: BookingMeta = { ...meta, sol: undefined };
  const content = eventContent(confirmed, event.start, origin);
  const saved = await calendar().updateEvent(event.id, {
    summary: content.summary,
    descriptionText: content.text,
    descriptionHtml: content.html,
    start: event.start,
    end: event.end,
    attendee: guestOf(confirmed),
    meta: confirmed,
  });
  await notifyOrInvite("confirmacion", saved, confirmed, origin);
  await record({ tipo: "confirmada", origen: "spa", meta: confirmed, servicios: serviceNames(meta), cita: event.start, por });
}

export type PendingRequest = { code: string; name: string; services: string; date: string; label: string };

/** Solicitudes por confirmar de los próximos 90 días, sin importar la semana que se vea. */
export async function pendingRequests(): Promise<PendingRequest[]> {
  const now = new Date();
  const events = await calendar().listEvents(now, addMinutes(now, STAFF_RULES.maxDaysAhead * 1440));
  return events
    .filter((e) => e.booking?.sol && e.start > now)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .map((e) => {
      const date = localDate(e.start);
      return { code: e.booking!.code, name: e.booking!.name, services: serviceNames(e.booking!), date, label: `${formatLongDate(date)}, ${formatTime12(localTime(e.start))}` };
    });
}

/** Reserva ficticia para la vista previa de los correos y las pruebas. */
export function sampleBooking(serviceIds: string[], extra: Partial<BookingMeta> = {}): BookingView {
  let offset = 0;
  const items = serviceIds.map((s) => {
    const item = { s, p: [BOOKABLE_TEAM[0].id], o: offset };
    offset += getService(s)?.durationMin ?? 0;
    return item;
  });
  const start = toInstant(addDays(localDate(new Date()), 5), "11:00");
  const meta: BookingMeta = { code: "EJEMPL22", name: "Camila Ejemplo", email: "camila@example.com", phone: "300 123 4567", items, c: new Date().toISOString(), ...extra };
  return toView({ id: "ejemplo", start, end: addMinutes(start, offset), allDay: false, free: false, booking: meta }, meta);
}
