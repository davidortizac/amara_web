import { errorResponse, json } from "@/lib/api";
import { getAgenda } from "@/lib/bookings";
import { requirePanel } from "@/lib/panel-auth";

export async function GET(req: Request) {
  const who = await requirePanel(req);
  if (who instanceof Response) return who;
  try {
    return json({ days: await getAgenda(new URL(req.url).searchParams.get("desde") ?? "") });
  } catch (err) {
    return errorResponse(err);
  }
}
