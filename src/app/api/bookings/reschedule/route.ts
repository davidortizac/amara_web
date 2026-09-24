import { errorResponse, json, limited, originOf, readJson } from "@/lib/api";
import { rescheduleBooking, type BookingAuth } from "@/lib/bookings";

export async function POST(req: Request) {
  const blocked = limited(req, "modify", 10, 10 * 60_000);
  if (blocked) return blocked;
  try {
    const { code, date, time, ...auth } = await readJson<{ code: string; date: string; time: string } & BookingAuth>(req);
    const booking = await rescheduleBooking(code, auth, date, time, originOf(req));
    return json({ booking });
  } catch (err) {
    return errorResponse(err);
  }
}
