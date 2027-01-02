import "server-only";
import { randomUUID } from "node:crypto";
import { BUSINESS } from "@/content/business";
import type { BookingView } from "./bookings";
import { bookingMail, spaMail, type Mail, type MailKind, type SpaNotice } from "./mail-template";

/**
 * Envío de correos con la API de Gmail, desde el correo de contacto y con el
 * mismo refresh token del calendario (permiso gmail.send: solo enviar).
 * Con EMAIL_PROVIDER vacío, los correos los envía el calendario.
 */
export const mailEnabled = () => process.env.EMAIL_PROVIDER === "gmail";

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const wrapped = (s: string) => b64(s).replace(/.{76}/g, "$&\r\n");

/** Asunto con tildes: palabras codificadas de máximo 75 caracteres (RFC 2047). */
function encodeHeader(s: string): string {
  const chars = [...s];
  const words: string[] = [];
  for (let i = 0; i < chars.length; i += 20) words.push(`=?UTF-8?B?${b64(chars.slice(i, i + 20).join(""))}?=`);
  return words.join("\r\n ");
}

export function buildMime(to: string, mail: Mail, replyTo?: string): string {
  // El correo ya se validó al reservar; esto impide inyectar encabezados si cambia esa regla.
  if (/[\s<>,;:"]/.test(to + (replyTo ?? ""))) throw new Error("Destinatario inválido");
  const mixed = `amara-${randomUUID()}`;
  const alt = `amara-${randomUUID()}`;
  const part = (type: string, content: string, extra: string[] = []) => [`Content-Type: ${type}`, "Content-Transfer-Encoding: base64", ...extra, "", wrapped(content), ""];
  return [
    `From: AMARA Spa <${BUSINESS.email}>`,
    `To: ${to}`,
    ...(replyTo ? [`Reply-To: ${replyTo}`] : []),
    `Subject: ${encodeHeader(mail.subject)}`,
    "MIME-Version: 1.0",
    "Auto-Submitted: auto-generated",
    `Content-Type: multipart/mixed; boundary="${mixed}"`,
    "",
    `--${mixed}`,
    `Content-Type: multipart/alternative; boundary="${alt}"`,
    "",
    `--${alt}`,
    ...part("text/plain; charset=UTF-8", mail.text),
    `--${alt}`,
    ...part("text/html; charset=UTF-8", mail.html),
    `--${alt}--`,
    "",
    ...(mail.ics
      ? [`--${mixed}`, ...part('text/calendar; charset=UTF-8; method=PUBLISH; name="reserva-amara.ics"', mail.ics, ['Content-Disposition: attachment; filename="reserva-amara.ics"'])]
      : []),
    `--${mixed}--`,
    "",
  ].join("\r\n");
}

let token: { value: string; expires: number } | undefined;

async function accessToken(): Promise<string> {
  if (token && token.expires > Date.now() + 60_000) return token.value;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN ?? "",
      grant_type: "refresh_token",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Google OAuth: ${res.status}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: json.access_token, expires: Date.now() + json.expires_in * 1000 };
  return token.value;
}

export function sendBookingMail(kind: MailKind, booking: BookingView, origin: string, reason?: string): Promise<boolean> {
  return send(booking.email, () => bookingMail(kind, booking, origin, reason));
}

/** Aviso al buzón del spa. Al responderlo, se le escribe a la persona. */
export function sendSpaMail(notice: SpaNotice): Promise<boolean> {
  return send(BUSINESS.email, () => spaMail(notice), notice.email);
}

/** Devuelve false si el correo no salió; nunca interrumpe la reserva. */
async function send(to: string, mail: () => Mail, replyTo?: string): Promise<boolean> {
  if (!mailEnabled()) return false;
  try {
    const raw = Buffer.from(buildMime(to, mail(), replyTo), "utf8").toString("base64url");
    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Gmail: ${res.status} ${(await res.text()).slice(0, 300)}`);
    return true;
  } catch (err) {
    console.error("[correo]", err instanceof Error ? err.message : err);
    return false;
  }
}
