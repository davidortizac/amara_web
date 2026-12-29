import "server-only";
import { BookingError } from "./bookings";
import { CalendarError } from "./calendar";
import { clientIp, rateLimit, type Bucket } from "./rate-limit";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function errorResponse(err: unknown) {
  if (err instanceof BookingError) return json({ error: err.message }, err.status);
  if (err instanceof CalendarError) {
    console.error("[calendar]", err.message);
    return json({ error: "No pudimos conectar con la agenda en este momento. Intenta de nuevo en unos minutos o escríbenos por WhatsApp." }, 503);
  }
  console.error(err);
  return json({ error: "Ocurrió un error inesperado. Intenta de nuevo." }, 500);
}

/** Devuelve una respuesta 429 si se superó el límite, o null si puede continuar. */
export async function limited(req: Request, bucket: Bucket) {
  return (await rateLimit(bucket, clientIp(req)))
    ? null
    : json({ error: "Demasiadas solicitudes. Espera un momento e intenta de nuevo." }, 429);
}

export function originOf(req: Request): string {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || new URL(req.url).origin;
}

export async function readJson<T>(req: Request): Promise<T> {
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new BookingError("Solicitud inválida.");
  return body as T;
}
