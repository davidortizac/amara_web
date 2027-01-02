import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, addMinutes, isoWeekday, localDate, toInstant } from "@/lib/time";
import type { BookingMeta, CalendarEvent } from "@/lib/calendar";

const fake = vi.hoisted(() => ({ events: [] as CalendarEvent[], cancelled: [] as unknown[][], notices: [] as string[], guests: [] as (string | undefined)[] }));
vi.mock("@/lib/calendar", async (original) => ({
  ...(await original<object>()),
  calendar: () => ({
    listEvents: async () => fake.events,
    findByCode: async (c: string) => fake.events.find((e) => e.booking?.code === c) ?? null,
    createEvent: async (i: { start: Date; end: Date; meta: BookingMeta }) => {
      const ev: CalendarEvent = { id: `id-${i.meta.code}`, start: i.start, end: i.end, allDay: false, free: false, booking: i.meta };
      fake.events = [...fake.events, ev];
      return ev;
    },
    cancelEvent: async (...a: unknown[]) => {
      fake.cancelled.push(a);
      fake.events = fake.events.filter((e) => e.id !== a[0]);
    },
    updateEvent: async (id: string, i: { start: Date; end: Date; meta: BookingMeta; attendee?: { email: string } }) => {
      fake.guests.push(i.attendee?.email);
      const ev = { ...fake.events.find((e) => e.id === id)!, start: i.start, end: i.end, booking: i.meta };
      fake.events = fake.events.map((e) => (e.id === id ? ev : e));
      return ev;
    },
    setMeta: async (id: string, meta: BookingMeta) => {
      fake.events = fake.events.map((e) => (e.id === id ? { ...e, booking: meta } : e));
    },
    createNotice: async (t: string) => void fake.notices.push(t),
  }),
}));

const { cancelBooking, getAgenda, markAttendance, createBooking, pendingRequests, staffCancel, staffConfirm, staffReschedule, staffSlots } = await import("@/lib/bookings");
const { listNovedades } = await import("@/lib/novedades");
const { checkClaims, isAllowed, requirePanel, sessionCookie, sessionEmail } = await import("@/lib/panel-auth");

const ORIGIN = "http://localhost:3000";
let day = addDays(localDate(new Date()), 7);
while (isoWeekday(day) > 5) day = addDays(day, 1);

function booking(code: string, start: Date): CalendarEvent {
  return {
    id: `id-${code}`, start, end: addMinutes(start, 60), allDay: false, free: false,
    booking: { code, name: "Ana Prueba", email: "ana@example.com", phone: "3001234567", items: [{ s: "ritual-luminoso", p: ["lina-ortiz"], o: 0 }], n: "Alergia", c: "2026-01-01T00:00:00Z" },
  };
}

beforeEach(() => {
  fake.events = [booking("FUTURA22", toInstant(day, "11:00")), booking("PASADA22", addMinutes(new Date(), -120))];
  fake.cancelled = [];
  fake.notices = [];
  fake.guests = [];
});
afterEach(() => vi.unstubAllEnvs());

describe("acceso al panel", () => {
  const value = (email: string) => sessionCookie(email).split(";")[0].split("=").slice(1).join("=");

  it("solo entran los correos autorizados", () => {
    expect(isAllowed("Contacto@amaraspa.com.co")).toBe(true);
    expect(isAllowed("otra@gmail.com")).toBe(false);
    vi.stubEnv("PANEL_EMAILS", "lina@example.com, yessica@example.com");
    expect(isAllowed("yessica@example.com")).toBe(true);
    expect(isAllowed("contacto@amaraspa.com.co")).toBe(false);
  });

  it("rechaza sesiones alteradas, vencidas o de correos retirados", () => {
    const ok = value("contacto@amaraspa.com.co");
    expect(sessionEmail(ok)).toBe("contacto@amaraspa.com.co");
    const forged = Buffer.from(JSON.stringify({ email: "contacto@amaraspa.com.co", exp: 9e9 })).toString("base64url");
    expect(sessionEmail(`${forged}.${ok.split(".")[1]}`)).toBeNull();
    expect(sessionEmail(`${ok}.x`)).toBeNull();
    expect(sessionEmail(undefined)).toBeNull();
    vi.useFakeTimers({ now: Date.now() + 13 * 3600_000 });
    expect(sessionEmail(ok)).toBeNull();
    vi.useRealTimers();
    vi.stubEnv("PANEL_EMAILS", "lina@example.com");
    expect(sessionEmail(ok)).toBeNull();
  });

  it("exige sesión y, para cambios, que la solicitud venga de la propia página", async () => {
    const cookie = `amara_panel=${value("contacto@amaraspa.com.co")}`;
    const post = (headers: Record<string, string>) => requirePanel(new Request(`${ORIGIN}/api/panel/citas`, { method: "POST", headers }));
    expect(((await post({ origin: ORIGIN })) as Response).status).toBe(401);
    expect(((await post({ cookie })) as Response).status).toBe(403);
    expect(((await post({ cookie, origin: "https://malo.example" })) as Response).status).toBe(403);
    expect(await post({ cookie, origin: ORIGIN })).toBe("contacto@amaraspa.com.co");
  });

  it("valida la respuesta de Google", () => {
    const c = { iss: "https://accounts.google.com", aud: "app", exp: Date.now() / 1000 + 60, nonce: "n", email: "A@b.co", email_verified: true };
    expect(checkClaims(c, "n", "app")).toBe("a@b.co");
    for (const bad of [{ iss: "x" }, { aud: "otra" }, { exp: 1 }, { nonce: "z" }, { email_verified: false }]) expect(checkClaims({ ...c, ...bad }, "n", "app")).toBeNull();
    expect(checkClaims({ ...c, aud: "" }, "n", "")).toBeNull();
  });
});

describe("carrito: planes y parejas", () => {
  const contact = { name: "Ana Prueba", email: "ana@example.com", phone: "3001234567" };

  it("un plan reserva su primera sesión con el precio del plan", async () => {
    const b = await createBooking({ ...contact, plan: "silueta-5", items: [{ serviceId: "silueta-definida" }], date: day, time: "15:00" }, ORIGIN);
    expect(b.quote.total).toBe(575_000);
    expect(b.plan?.name).toContain("5 sesiones");
    expect(b.pending).toBe(false);
    await expect(createBooking({ ...contact, plan: "silueta-5", items: [{ serviceId: "ritual-luminoso" }], date: day, time: "13:00" }, ORIGIN)).rejects.toThrow(/plan/);
  });

  it("una pareja entra como solicitud, aparta el horario y el spa la confirma", async () => {
    const b = await createBooking({ ...contact, items: [{ serviceId: "hechizo-herbal" }], date: day, time: "15:00" }, ORIGIN);
    expect(b.pending).toBe(true);
    expect(fake.notices[0]).toContain("Solicitud por confirmar");
    expect((await pendingRequests()).map((p) => p.code)).toEqual([b.code]);
    await expect(createBooking({ ...contact, items: [{ serviceId: "ritual-luminoso" }], date: day, time: "15:00" }, ORIGIN)).rejects.toThrow(/ocuparse/);
    await staffConfirm(b.code, ORIGIN, "contacto@amaraspa.com.co");
    expect(await pendingRequests()).toEqual([]);
    expect((await listNovedades())[0].tipo).toBe("confirmada");
  });
});

describe("gestión de citas", () => {
  it("muestra citas y bloqueos, pero no los eventos libres", async () => {
    const base = { allDay: false, start: toInstant(day, "15:00"), end: toInstant(day, "16:00") };
    fake.events.push({ ...base, id: "b", free: false, summary: "Reunión" }, { ...base, id: "aviso", free: true, summary: "Aviso" });
    const [d] = await getAgenda(day, 1);
    expect(d.entries.map((e) => (e.kind === "cita" ? e.code : e.title))).toEqual(["FUTURA22", "Reunión"]);
  });

  it("el spa cancela con motivo, libera el horario y queda en el historial sin notas de salud", async () => {
    await expect(staffCancel("FUTURA22", " ", ORIGIN, "spa")).rejects.toThrow("motivo");
    await staffCancel("FUTURA22", "Se fue la luz", ORIGIN, "spa");
    expect(fake.cancelled[0][2]).toContain("Se fue la luz");
    expect(fake.events).toHaveLength(1);
    expect(fake.notices).toHaveLength(0);
    const [last] = await listNovedades();
    expect(last).toMatchObject({ tipo: "cancelacion", origen: "spa", motivo: "Se fue la luz", codigo: "FUTURA22" });
    expect(JSON.stringify(last)).not.toContain("Alergia");
  });

  it("avisa al spa cuando cancela el cliente", async () => {
    await cancelBooking("FUTURA22", { email: "ana@example.com" }, ORIGIN);
    expect(fake.notices).toEqual(["Cita cancelada: Ana Prueba"]);
  });

  it("si el correo de AMARA falla al mover, el calendario invita al cliente; al cancelar, se informa", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "gmail");
    vi.stubGlobal("fetch", async () => new Response("no", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fake.events[0].booking!.m = 1;
    await staffReschedule("FUTURA22", day, "12:00", ORIGIN, "spa");
    expect(fake.guests).toEqual([undefined, "ana@example.com"]);
    expect(fake.events[0].booking!.m).toBeUndefined();
    fake.events[0].booking!.m = 1;
    expect(await staffCancel("FUTURA22", "Se fue la luz", ORIGIN, "spa")).toEqual({ emailed: false });
    vi.unstubAllGlobals();
  });

  it("el spa mueve la cita solo a horarios libres", async () => {
    fake.events.push({ id: "b", start: toInstant(day, "15:00"), end: toInstant(day, "16:00"), allDay: false, free: false });
    const times = (await staffSlots("FUTURA22", day)).slots.map((s) => s.time);
    expect(times).toContain("11:30"); // su propio horario no cuenta como ocupado
    expect(times).not.toContain("15:00");
    await expect(staffReschedule("FUTURA22", day, "15:00", ORIGIN, "spa")).rejects.toThrow();
    expect((await staffReschedule("FUTURA22", day, "12:00", ORIGIN, "spa")).time).toBe("12:00");
  });

  it("después de empezar solo se marca la asistencia", async () => {
    await expect(staffCancel("PASADA22", "motivo", ORIGIN, "spa")).rejects.toThrow("ya empezó");
    await expect(markAttendance("FUTURA22", "asistio", "spa")).rejects.toThrow("ya empezó");
    await markAttendance("PASADA22", "no-asistio", "spa");
    expect(fake.events.find((e) => e.id === "id-PASADA22")!.booking!.st).toBe("no-asistio");
    expect((await listNovedades())[0].tipo).toBe("no-asistio");
  });
});
