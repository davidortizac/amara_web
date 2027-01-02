import { originOf } from "@/lib/api";

/** Enlace corto del recordatorio de WhatsApp: código de la reserva seguido de su firma. */
export async function GET(req: Request, ctx: RouteContext<"/r/[id]">) {
  const { id } = await ctx.params;
  const m = /^([A-Z0-9]{8})([\w-]{24})$/.exec(id);
  const to = m ? `/mis-reservas?codigo=${m[1]}&t=${m[2]}` : "/mis-reservas";
  return new Response(null, { status: 303, headers: { Location: `${originOf(req)}${to}`, "Cache-Control": "no-store" } });
}
