import { errorResponse, json, limited, originOf, readJson } from "@/lib/api";
import { cancelBooking, type BookingAuth } from "@/lib/bookings";

export async function POST(req: Request) {
  const blocked = await limited(req, "account");
  if (blocked) return blocked;
  try {
    const { code, ...auth } = await readJson<{ code: string } & BookingAuth>(req);
    await cancelBooking(code, auth, originOf(req));
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
