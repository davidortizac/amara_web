import { errorResponse, json, limited, originOf, readJson } from "@/lib/api";
import { createBooking, type CreateBookingInput } from "@/lib/bookings";
import { clientIp } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";

export async function POST(req: Request) {
  const blocked = await limited(req, "book");
  if (blocked) return blocked;
  try {
    const body = await readJson<CreateBookingInput & { website?: string; turnstile?: string }>(req);
    // Campo trampa anti-bots: las personas no lo ven ni lo llenan.
    if (body.website) return json({ error: "Solicitud inválida." }, 400);
    if (!(await verifyTurnstile(body.turnstile, clientIp(req)))) {
      return json({ error: "No pudimos verificar que eres una persona. Intenta de nuevo.", code: "captcha" }, 403);
    }
    const booking = await createBooking(body, originOf(req));
    return json({ booking }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
