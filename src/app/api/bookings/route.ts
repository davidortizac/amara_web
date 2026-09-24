import { errorResponse, json, limited, originOf, readJson } from "@/lib/api";
import { createBooking, type CreateBookingInput } from "@/lib/bookings";

export async function POST(req: Request) {
  const blocked = limited(req, "book", 6, 10 * 60_000);
  if (blocked) return blocked;
  try {
    const body = await readJson<CreateBookingInput & { website?: string }>(req);
    // Campo trampa anti-bots: las personas no lo ven ni lo llenan.
    if (body.website) return json({ error: "Solicitud inválida." }, 400);
    const booking = await createBooking(body, originOf(req));
    return json({ booking }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
