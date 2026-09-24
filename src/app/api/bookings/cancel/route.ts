import { errorResponse, json, limited, readJson } from "@/lib/api";
import { cancelBooking, type BookingAuth } from "@/lib/bookings";

export async function POST(req: Request) {
  const blocked = limited(req, "modify", 10, 10 * 60_000);
  if (blocked) return blocked;
  try {
    const { code, ...auth } = await readJson<{ code: string } & BookingAuth>(req);
    await cancelBooking(code, auth);
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
