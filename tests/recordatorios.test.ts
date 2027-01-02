import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BookingMeta, CalendarEvent } from "@/lib/calendar";
import { addMinutes, toInstant } from "@/lib/time";

const fake = vi.hoisted(() => ({ events: [] as CalendarEvent[] }));
vi.mock("@/lib/calendar", async (original) => ({ ...(await original<object>()), calendar: () => ({ listEvents: async () => fake.events }) }));
const { dueReminders, remindersFor, runReminders } = await import("@/lib/recordatorios");
const { whatsappNumber } = await import("@/lib/whatsapp");
const { sign } = await import("@/lib/signing");
const { POST } = await import("@/app/api/recordatorios/route");

const START = toInstant("2027-01-13", "15:00");
const cita = (code: string, extra: Partial<BookingMeta> = {}, start = START): CalendarEvent => ({
  id: code, start, end: addMinutes(start, 60), allDay: false, free: false,
  booking: { code, name: "Ana Prueba", email: "ana@example.com", phone: "300 123 4567", items: [{ s: "ritual-luminoso", p: ["lina-ortiz"], o: 0 }], c: "2027-01-05T15:00:00Z", ...extra },
});
const at = (day: string, time: string) => toInstant(`2027-01-${day}`, time);
const kinds = (now: Date, e = cita("AAAAAAA2")) => dueReminders([e], now).map((d) => d.tipo);
const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => Response.json({ messages: [{ id: "1" }] }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("WHATSAPP_TOKEN", "t");
  vi.stubEnv("WHATSAPP_PHONE_ID", "123");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("recordatorios por WhatsApp", () => {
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
    await Promise.all([runReminders(at("12", "10:00")), runReminders(at("12", "10:00"))]);
    await runReminders(at("12", "10:15"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.to).toBe("573001234567");
    expect(body.template.name).toBe("recordatorio_dia_antes");
    expect(body.template.components[0].parameters.map((p: { text: string }) => p.text)).toEqual(["Ana", "miércoles, 13 de enero de 2027", "3:00 p. m."]);
    expect(body.template.components[1].parameters[0].text).toMatch(/^BBBBBBB2[\w-]{24}$/);
    fake.events = [cita("BBBBBBB2", {}, toInstant("2027-01-13", "16:00"))];
    await runReminders(at("12", "10:30"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("reintenta fallas temporales, no las definitivas ni las dudosas, y el panel lo muestra", async () => {
    fake.events = [cita("CCCCCCC2")];
    fetchMock.mockImplementationOnce(async () => Response.json({ error: { code: 130429 } }, { status: 400 }));
    await runReminders(at("12", "10:00"));
    expect((await remindersFor([{ code: "CCCCCCC2", start: START }])).CCCCCCC2[0].estado).toBe("reintentar");
    expect((await runReminders(at("12", "10:15"))).enviados).toBe(1);
    for (const [code, fail] of [["DDDDDDD2", async () => Response.json({ error: { code: 132001 } }, { status: 404 })], ["EEEEEEE2", async () => { throw new Error("timeout"); }]] as const) {
      fake.events = [cita(code)];
      fetchMock.mockImplementationOnce(fail);
      expect((await runReminders(at("12", "10:00"))).fallidos).toBe(1);
      expect(await runReminders(at("12", "10:15"))).toMatchObject({ enviados: 0, fallidos: 0 });
      expect((await remindersFor([{ code, start: START }]))[code][0].estado).toBe("fallo");
    }
  });

  it("sin credenciales no envía y la tarea exige una firma vigente", async () => {
    const call = (time: string, firma: string) => POST(new Request("https://amaraspa.com.co/api/recordatorios", { method: "POST", headers: { "x-amara-hora": time, "x-amara-firma": firma } }));
    vi.stubEnv("WHATSAPP_TOKEN", "");
    fake.events = [cita("FFFFFFF2")];
    const now = String(Date.now());
    const old = String(Date.now() - 3600_000);
    expect((await call(now, "x")).status).toBe(401);
    expect((await call(old, sign(`recordatorios:${old}`, 43))).status).toBe(401);
    const ok = await call(now, sign(`recordatorios:${now}`, 43));
    expect(await ok.json()).toEqual({ activo: false, enviados: 0, fallidos: 0 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("completa el indicativo de Colombia y rechaza números incompletos", () => {
    expect(whatsappNumber("300 123 4567")).toBe("573001234567");
    expect(whatsappNumber("+57 300-123-4567")).toBe("573001234567");
    expect(whatsappNumber("+1 305 555 0100")).toBe("13055550100");
    expect(whatsappNumber("6041234")).toBeNull();
  });
});
