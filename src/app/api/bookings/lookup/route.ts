import { errorResponse, json, limited, readJson } from "@/lib/api";
import { getBooking, type BookingAuth } from "@/lib/bookings";

export async function POST(req: Request) {
  const blocked = await limited(req, "account");
  if (blocked) return blocked;
  try {
    const { code, ...auth } = await readJson<{ code: string } & BookingAuth>(req);
    return json({ booking: await getBooking(code, auth) });
  } catch (err) {
    return errorResponse(err);
  }
}
