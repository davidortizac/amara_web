import "server-only";

/**
 * Envío de plantillas por la API oficial de WhatsApp (Cloud API de Meta).
 * Sin WHATSAPP_TOKEN y WHATSAPP_PHONE_ID no se envía nada.
 */
const API = "https://graph.facebook.com/v26.0";

export const whatsappEnabled = () => !!process.env.WHATSAPP_TOKEN && !!process.env.WHATSAPP_PHONE_ID;

/** Número con indicativo y solo dígitos. Un celular de 10 dígitos se toma como colombiano. */
export function whatsappNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (/^3\d{9}$/.test(digits)) return `57${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
}

export type SendResult = { ok: true } | { ok: false; retry: boolean; error: string };

/** Límites y fallas temporales de Meta que documentan "intentar de nuevo". */
const TEMPORARY = new Set([4, 80007, 130429, 131000, 131016, 131056]);

export async function sendTemplate(phone: string, template: string, params: string[], buttonPath?: string): Promise<SendResult> {
  const to = whatsappNumber(phone);
  if (!to) return { ok: false, retry: false, error: "El celular no es válido para WhatsApp" };
  const text = (t: string) => ({ type: "text", text: t });
  let res: Response;
  try {
    res = await fetch(`${API}/${process.env.WHATSAPP_PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "template",
        template: {
          name: template,
          language: { code: "es" },
          components: [
            { type: "body", parameters: params.map(text) },
            ...(buttonPath ? [{ type: "button", sub_type: "url", index: "0", parameters: [text(buttonPath)] }] : []),
          ],
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    // No se sabe si Meta lo recibió: no se repite, para no escribirle dos veces a la persona.
    return { ok: false, retry: false, error: "WhatsApp no respondió" };
  }
  if (res.ok) return { ok: true };
  const code = ((await res.json().catch(() => null)) as { error?: { code?: number } } | null)?.error?.code;
  return { ok: false, retry: res.status === 429 || res.status >= 500 || TEMPORARY.has(code ?? 0), error: `WhatsApp rechazó el envío (${code ?? res.status})` };
}
