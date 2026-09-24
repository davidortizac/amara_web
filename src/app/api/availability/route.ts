import { errorResponse, json, limited, readJson } from "@/lib/api";
import { getAvailability, type BookingAuth, type ItemRequest } from "@/lib/bookings";

type Body = {
  from: string;
  to: string;
  items: ItemRequest[];
  /** Al reprogramar: reserva que se excluye de la ocupación. */
  excludeCode?: string;
  auth?: BookingAuth;
};

export async function POST(req: Request) {
  const blocked = limited(req, "availability", 60);
  if (blocked) return blocked;
  try {
    const body = await readJson<Body>(req);
    const days = await getAvailability(body.from, body.to, body.items, {
      excludeCode: body.excludeCode,
      auth: body.auth,
    });
    return json({ days });
  } catch (err) {
    return errorResponse(err);
  }
}
