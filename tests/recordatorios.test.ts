import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BookingMeta, CalendarEvent } from "@/lib/calendar";
import { addMinutes, toInstant } from "@/lib/time";

const fake = vi.hoisted(() => ({ events: [] as CalendarEvent[] }));
vi.mock("@/lib/calendar", async (original) => ({ ...(await original<object>()), calendar: () => ({ listEvents: async () => fake.events }) }));
const { dueReminders, remindersFor, runReminders } = await import("@/lib/recordatorios");
const { sign } = await import("@/lib/signing");
const { POST } = await import("@/app/api/recordatorios/route");

const START = toInstant("2027-01-13", "15:00");
const cita = (code: string, extra: Partial<BookingMeta> = {}, start = START): CalendarEvent => ({
  id: code, start, end: addMinutes(start, 60), allDay: false, free: false,
  booking: { code, name: "Ana Prueba", email: "ana@example.com", phone: "300 123 4567", items: [{ s: "ritual-luminoso", p: ["lina-ortiz"], o: 0 }], c: "2027-01-05T15:00:00Z", ...extra },
});
const at = (day: string, time: string) => toInstant(`2027-01-${day}`, time);
const kinds = (now: Date, e = cita("AAAAAAA2")) => dueReminders([e], now).map((d) => d.tipo);
const ORIGIN = "https://amaraspa.com.co";
const sends = vi.fn();

beforeEach(() => {
  sends.mockReset().mockImplementation(async () => Response.json({ id: "1" }));
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) =>
    url.includes("oauth2") ? Response.json({ access_token: "t", expires_in: 3600 }) : sends(Buffer.from(JSON.parse(init.body).raw, "base64url").toString()));
  vi.stubEnv("EMAIL_PROVIDER", "gmail");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("recordatorios por correo", () => {
  it("corresponden el día anterior desde las 10 y dos horas antes", () => {
    expect(kinds(at("11", "15:00"))).toEqual([]);
    expect(kinds(at("12", "09:59"))).toEqual([]);
    expect(kinds(at("12", "10:00"))).toEqual(["dia-antes"]);
    expect(kinds(at("12", "20:00"))).toEqual([]);
    expect(kinds(at("13", "12:59"))).toEqual([]);
    expect(kinds(at("13", "13:00"))).toEqual(["dos-horas"]);
    expect(kinds(at("13", "14:30"))).toEqual([]);
  });

  it("no recuerda solicitudes sin confirmar y espera si acaba de reservar", () => {
    expect(kinds(at("12", "10:00"), cita("AAAAAAA2", { sol: 1 }))).toEqual([]);
    const reciente = cita("AAAAAAA2", { c: at("12", "11:00").toISOString() });
    expect(kinds(at("12", "12:45"), reciente)).toEqual([]);
    expect(kinds(at("12", "13:00"), reciente)).toEqual(["dia-antes"]);
  });

  it("envía una sola vez, también con ejecuciones simultáneas, y vuelve a recordar si la cita se mueve", async () => {
    fake.events = [cita("BBBBBBB2")];
    await Promise.all([runReminders(ORIGIN, at("12", "10:00")), runReminders(ORIGIN, at("12", "10:00"))]);
    await runReminders(ORIGIN, at("12", "10:15"));
    expect(sends).toHaveBeenCalledTimes(1);
    expect(sends.mock.calls[0][0]).toContain("To: ana@example.com");
    fake.events = [cita("BBBBBBB2", {}, toInstant("2027-01-13", "16:00"))];
    await runReminders(ORIGIN, at("12", "10:30"));
    expect(sends).toHaveBeenCalledTimes(2);
  });

  it("reintenta hasta cuatro veces y el panel muestra el resultado", async () => {
    const state = async (code: string) => (await remindersFor([{ code, start: START }]))[code][0].estado;
    fake.events = [cita("CCCCCCC2")];
    sends.mockImplementationOnce(async () => new Response("no", { status: 503 }));
    await runReminders(ORIGIN, at("12", "10:00"));
    expect(await state("CCCCCCC2")).toBe("reintentar");
    await runReminders(ORIGIN, at("12", "10:15"));
    expect(await state("CCCCCCC2")).toBe("enviado");
    fake.events = [cita("DDDDDDD2")];
    sends.mockReset().mockImplementation(async () => new Response("no", { status: 503 }));
    for (const m of ["10:00", "10:15", "10:30", "10:45", "11:00"]) await runReminders(ORIGIN, at("12", m));
    expect(sends).toHaveBeenCalledTimes(4);
    expect(await state("DDDDDDD2")).toBe("fallo");
  });

  it("sin correo activo no envía y la tarea exige una firma vigente", async () => {
    const call = (time: string, firma: string) => POST(new Request("https://amaraspa.com.co/api/recordatorios", { method: "POST", headers: { "x-amara-hora": time, "x-amara-firma": firma } }));
    vi.stubEnv("EMAIL_PROVIDER", "");
    fake.events = [cita("FFFFFFF2")];
    const now = String(Date.now());
    const old = String(Date.now() - 3600_000);
    expect((await call(now, "x")).status).toBe(401);
    expect((await call(old, sign(`recordatorios:${old}`, 43))).status).toBe(401);
    const ok = await call(now, sign(`recordatorios:${now}`, 43));
    expect(await ok.json()).toEqual({ activo: false, enviados: 0, fallidos: 0 });
    expect(sends).not.toHaveBeenCalled();
  });
});
