import { errorResponse, json, originOf, readJson } from "@/lib/api";
import { BookingError, markAttendance, staffCancel, staffConfirm, staffReschedule } from "@/lib/bookings";
import { requirePanel } from "@/lib/panel-auth";

type Body = { accion: string; codigo: string; motivo?: string; fecha?: string; hora?: string; asistencia?: string };

export async function POST(req: Request) {
  const who = await requirePanel(req);
  if (who instanceof Response) return who;
  try {
    const b = await readJson<Body>(req);
    if (b.accion === "cancelar") return json({ ok: true, ...(await staffCancel(b.codigo, b.motivo, originOf(req), who)) });
    if (b.accion === "mover") await staffReschedule(b.codigo, b.fecha ?? "", b.hora ?? "", originOf(req), who);
    else if (b.accion === "confirmar") await staffConfirm(b.codigo, originOf(req), who);
    else if (b.accion === "asistencia") await markAttendance(b.codigo, b.asistencia, who);
    else throw new BookingError("Solicitud inválida.");
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
