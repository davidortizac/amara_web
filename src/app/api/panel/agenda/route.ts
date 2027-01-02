import { errorResponse, json } from "@/lib/api";
import { getAgenda, pendingRequests } from "@/lib/bookings";
import { requirePanel } from "@/lib/panel-auth";

export async function GET(req: Request) {
  const who = await requirePanel(req);
  if (who instanceof Response) return who;
  try {
    const [days, pending] = await Promise.all([getAgenda(new URL(req.url).searchParams.get("desde") ?? ""), pendingRequests()]);
    return json({ days, pending });
  } catch (err) {
    return errorResponse(err);
  }
}
