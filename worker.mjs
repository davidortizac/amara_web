/**
 * Worker de Cloudflare: el sitio compilado por OpenNext más la tarea programada
 * que envía los recordatorios (ver "triggers" en wrangler.jsonc).
 */
import { createHmac } from "node:crypto";
import handler from "./.open-next/worker.js";

const worker = {
  fetch: handler.fetch,
  async scheduled(event, env, ctx) {
    const at = String(event.scheduledTime);
    // Mismo formato que sign() en src/lib/signing.ts: solo el propio Worker puede firmar la tarea.
    const firma = createHmac("sha256", env.BOOKING_SECRET).update(`recordatorios:${at}`).digest("base64url").slice(0, 43);
    const res = await handler.fetch(
      new Request("https://amaraspa.com.co/api/recordatorios", { method: "POST", headers: { "x-amara-hora": at, "x-amara-firma": firma } }),
      env,
      ctx,
    );
    const body = await res.text();
    if (!res.ok) throw new Error(`Recordatorios: ${res.status} ${body.slice(0, 200)}`);
    console.log("[recordatorios]", body);
  },
};

export default worker;
