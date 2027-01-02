import { errorResponse, json } from "@/lib/api";
import { staffSlots } from "@/lib/bookings";
import { requirePanel } from "@/lib/panel-auth";

export async function GET(req: Request) {
  const who = await requirePanel(req);
  if (who instanceof Response) return who;
  try {
    const q = new URL(req.url).searchParams;
    return json(await staffSlots(q.get("codigo"), q.get("fecha") ?? ""));
  } catch (err) {
    return errorResponse(err);
  }
}
