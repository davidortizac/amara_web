import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleBooking } from "@/lib/bookings";
import { buildMime, sendBookingMail, sendSpaMail } from "@/lib/mail";
import { bookingMail } from "@/lib/mail-template";

const ORIGIN = "https://amaraspa.com.co";
const b = sampleBooking(["purificacion-profunda", "pura-calma"]);
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("correos al cliente", () => {
  it("la confirmación trae sesión, valor, código, preparación, gestión, calendario y avisos legales", () => {
    const m = bookingMail("confirmacion", b, ORIGIN);
    for (const part of ["EJEM-PL22", "330.000", "/mis-reservas?codigo=EJEMPL22&amp;t=", "calendar.google.com", "Antes de tu cita", "Ley 1581", "embarazo", "Lina Marcela Ortiz"]) expect(m.html).toContain(part);
    for (const part of ["EJEM-PL22", "/mis-reservas?codigo=EJEMPL22&t=", "Ley 1581"]) expect(m.text).toContain(part);
    expect(m.ics).toContain("BEGIN:VEVENT");
    for (const line of m.ics!.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });

  it("la cancelación muestra el motivo, sin calendario ni gestión, y escapa el contenido", () => {
    const m = bookingMail("cancelacion", { ...b, name: "<b>Ana</b> Ruiz" }, ORIGIN, "Luz & <agua>");
    expect(m.html).toContain("Luz &amp; &lt;agua&gt;");
    expect(m.html).not.toContain("<b>Ana");
    expect(m.html).not.toContain("calendar.google.com");
    expect(m.ics).toBeUndefined();
  });

  it("la solicitud no promete una cita en firme y el plan muestra su valor", () => {
    const s = bookingMail("solicitud", sampleBooking(["hechizo-herbal"], { sol: 1 }), ORIGIN);
    expect(s.subject).toContain("Recibimos tu solicitud");
    expect(s.html).toContain("todavía no es una cita confirmada");
    expect(s.html).not.toContain("calendar.google.com");
    expect(s.ics).toBeUndefined();
    const p = bookingMail("confirmacion", sampleBooking(["silueta-definida"], { plan: "silueta-5" }), ORIGIN);
    for (const part of ["575.000", "primera sesión de tu plan", "dos cuotas"]) expect(p.html).toContain(part);
  });

  it("los recordatorios: el del día anterior permite cambiar la cita; el de dos horas antes no", () => {
    const d = bookingMail("dia-antes", b, ORIGIN);
    expect(d.subject).toContain("Mañana es tu cita");
    for (const part of ["Antes de tu cita", "/mis-reservas?codigo=EJEMPL22&amp;t=", "EJEM-PL22"]) expect(d.html).toContain(part);
    const h = bookingMail("dos-horas", b, ORIGIN);
    expect(h.subject).toContain("Tu cita es hoy");
    expect(h.html + h.text).not.toContain("/mis-reservas");
    expect(d.ics ?? h.ics).toBeUndefined();
  });

  it("avisa al buzón del spa, con respuesta directa al cliente y sin las notas de salud", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "gmail");
    const sent: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
      if (url.includes("oauth2")) return Response.json({ access_token: "t", expires_in: 3600 });
      sent.push(Buffer.from(JSON.parse(init.body).raw, "base64url").toString());
      return Response.json({ id: "1" });
    });
    const ok = await sendSpaMail({ title: "Nueva reserva", name: "Ana <b>Ruiz</b>", phone: "300", email: "ana@example.com", services: "Ritual luminoso", when: "Lunes, 4 de enero de 2027, 11:00 a. m.", total: "$ 95.000", code: "ABCD-EFGH", pending: false, hasNotes: true });
    expect(ok).toBe(true);
    expect(sent[0]).toContain("To: contacto@amaraspa.com.co\r\nReply-To: ana@example.com\r\n");
    const html = Buffer.from(sent[0].split("text/html; charset=UTF-8")[1].split("\r\n\r\n")[1], "base64").toString();
    for (const part of ["Ana &lt;b&gt;", "ABCD-EFGH", "Míralas en el panel", "/panel"]) expect(html).toContain(part);
  });

  it("arma un mensaje válido y rechaza destinatarios alterados", () => {
    const mime = buildMime("ana@example.com", bookingMail("confirmacion", b, ORIGIN));
    expect(mime).toMatch(/^From: AMARA Spa <contacto@amaraspa\.com\.co>\r\nTo: ana@example\.com\r\n/);
    expect(mime).toContain('filename="reserva-amara.ics"');
    for (const line of mime.split("\r\n")) expect(line.length).toBeLessThanOrEqual(200);
    expect(() => buildMime("ana@example.com\r\nBcc: x@y.co", bookingMail("cambio", b, ORIGIN))).toThrow();
  });

  it("si Gmail falla o no está activo, avisa sin interrumpir", async () => {
    expect(await sendBookingMail("confirmacion", b, ORIGIN)).toBe(false);
    vi.stubEnv("EMAIL_PROVIDER", "gmail");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fetch = vi.fn(async (url: string) => (url.includes("oauth2") ? Response.json({ access_token: "t", expires_in: 3600 }) : new Response("no", { status: 403 })));
    vi.stubGlobal("fetch", fetch);
    expect(await sendBookingMail("confirmacion", b, ORIGIN)).toBe(false);
    fetch.mockImplementation(async () => Response.json({ id: "1" }));
    expect(await sendBookingMail("confirmacion", b, ORIGIN)).toBe(true);
  });
});
