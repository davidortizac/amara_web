import "server-only";
import { safeEqual, sign } from "./signing";

/**
 * Verificación anti-bots con Cloudflare Turnstile.
 * Se activa al definir TURNSTILE_SECRET_KEY (servidor) y
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY (navegador). Sin ellas, no se exige.
 */
export function turnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY);
}

export async function verifyTurnstile(token: unknown): Promise<boolean> {
  if (!turnstileEnabled()) return true;
  if (typeof token !== "string" || !token || token.length > 2048) {
    console.warn("[turnstile] solicitud sin token");
    return false;
  }
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: process.env.TURNSTILE_SECRET_KEY!,
        // Sin remoteip: con IPv4/IPv6 o datos móviles, la IP puede cambiar entre la verificación y el envío.
        response: token,
      }),
    });
    const data = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!data.success) console.warn("[turnstile] rechazado:", data["error-codes"]?.join(", ") ?? "sin detalle");
    return data.success === true;
  } catch (err) {
    console.error("[turnstile]", err);
    return false;
  }
}

/*
 * Pase del chat: tras una verificación exitosa se entrega una cookie firmada
 * válida por 2 horas, para no pedir un desafío en cada mensaje.
 */
export const CHAT_PASS_COOKIE = "amara_chat";
const PASS_TTL_S = 2 * 60 * 60;

export function issueChatPass(): string {
  const exp = Math.floor(Date.now() / 1000) + PASS_TTL_S;
  const value = `${exp}.${sign(`chat:${exp}`)}`;
  return `${CHAT_PASS_COOKIE}=${value}; Path=/api/chat; Max-Age=${PASS_TTL_S}; HttpOnly; Secure; SameSite=Strict`;
}

export function hasValidChatPass(req: Request): boolean {
  const raw = req.headers
    .get("cookie")
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${CHAT_PASS_COOKIE}=`))
    ?.slice(CHAT_PASS_COOKIE.length + 1);
  if (!raw) return false;
  const [exp, sig] = raw.split(".");
  if (!exp || !sig || Number(exp) * 1000 < Date.now()) return false;
  return safeEqual(sig, sign(`chat:${exp}`));
}
