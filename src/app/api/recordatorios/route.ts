import { json, originOf } from "@/lib/api";
import { runReminders } from "@/lib/recordatorios";
import { safeEqual, sign } from "@/lib/signing";

/** La llama la tarea programada del Worker (worker.mjs), con una firma que vence a los 10 minutos. */
export async function POST(req: Request) {
  const at = req.headers.get("x-amara-hora") ?? "";
  const fresh = /^\d{13}$/.test(at) && Math.abs(Date.now() - Number(at)) < 10 * 60_000;
  if (!fresh || !safeEqual(req.headers.get("x-amara-firma") ?? "", sign(`recordatorios:${at}`, 43))) return json({ error: "No autorizado." }, 401);
  return json(await runReminders(originOf(req)));
}
