import { sampleBooking } from "@/lib/bookings";
import { originOf } from "@/lib/api";
import { bookingMail, type MailKind } from "@/lib/mail-template";
import { DEV_LOGIN } from "@/lib/panel-auth";

/** Vista previa de los correos con datos ficticios. Solo en `npm run dev`. */
export async function GET(req: Request) {
  if (!DEV_LOGIN) return new Response("No encontrado", { status: 404 });
  const q = new URL(req.url).searchParams;
  const kind = (["solicitud", "cambio", "cancelacion", "dia-antes", "dos-horas"].includes(q.get("tipo") ?? "") ? q.get("tipo") : "confirmacion") as MailKind;
  const services = (q.get("servicios") ?? "purificacion-profunda").split(",");
  const mail = bookingMail(kind, sampleBooking(services, { plan: q.get("plan") ?? undefined }), originOf(req), kind === "cancelacion" ? "Se fue la luz en el sector" : undefined);
  return new Response(mail.html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
