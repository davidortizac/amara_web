import { errorResponse, json } from "@/lib/api";
import { getAgenda, pendingRequests } from "@/lib/bookings";
import { requirePanel } from "@/lib/panel-auth";
import { remindersFor } from "@/lib/recordatorios";
import { toInstant } from "@/lib/time";
import { whatsappEnabled } from "@/lib/whatsapp";

export async function GET(req: Request) {
  const who = await requirePanel(req);
  if (who instanceof Response) return who;
  try {
    const [days, pending] = await Promise.all([getAgenda(new URL(req.url).searchParams.get("desde") ?? ""), pendingRequests()]);
    const bookings = days.flatMap((d) => d.entries.flatMap((e) => (e.kind === "cita" ? [{ code: e.code, start: toInstant(e.date, e.time) }] : [])));
    // Si el registro de envíos falla, la agenda se muestra igual.
    const reminders = whatsappEnabled()
      ? await remindersFor(bookings).catch((err) => {
          console.error("[recordatorios]", err instanceof Error ? err.message : err);
          return {};
        })
      : {};
    return json({ days, pending, reminders });
  } catch (err) {
    return errorResponse(err);
  }
}
