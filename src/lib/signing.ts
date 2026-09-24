import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function secret(): string {
  const s = process.env.BOOKING_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("Falta la variable de entorno BOOKING_SECRET");
  return "amara-dev-secret";
}

/** Firma HMAC-SHA256 corta (base64url) de un valor con BOOKING_SECRET. */
export function sign(value: string, length = 24): string {
  return createHmac("sha256", secret()).update(value).digest("base64url").slice(0, length);
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
