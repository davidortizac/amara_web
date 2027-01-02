import { BUSINESS, CHAT_LIMITS } from "@/content/business";
import { limited } from "@/lib/api";
import { clientIp } from "@/lib/rate-limit";
import { hasValidChatPass, issueChatPass, turnstileEnabled, verifyTurnstile } from "@/lib/turnstile";
import { dateContext, systemPrompt } from "@/lib/assistant/prompt";
import { assistantProvider, type ChatTurn } from "@/lib/assistant/providers";
import { estimateTokens, reserveUsage, type LimitReason } from "@/lib/assistant/usage";
import { formatTime12, localDate, localTime } from "@/lib/time";

export const maxDuration = 60;

/** Eventos NDJSON que recibe el widget. */
type StreamEvent =
  | { type: "text"; delta: string }
  | { type: "status"; message: string }
  | { type: "rewind"; to: number }
  | { type: "done" }
  | { type: "error"; message: string };

const FALLBACK_MESSAGE = `En este momento no puedo responder por aquí. Puedes reservar directamente en [Reservar](/reservar) o intentar de nuevo en unos minutos. Si es urgente, escríbenos por WhatsApp al ${BUSINESS.phoneDisplay}. 🤍`;

const LIMIT_MESSAGES: Record<LimitReason, string> = {
  visitante: `Por hoy llegamos al máximo de mensajes de este chat. Puedes reservar en [Reservar](/reservar) y mañana seguimos conversando. Si es urgente, escríbenos por WhatsApp al ${BUSINESS.phoneDisplay}. 🤍`,
  presupuesto: FALLBACK_MESSAGE,
  "sin-control": FALLBACK_MESSAGE,
};

function sanitize(raw: unknown): ChatTurn[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 200) return null;
  const out: ChatTurn[] = [];
  // Solo viaja lo reciente: una conversación larga no debe costar cada vez más.
  for (const m of raw.slice(-CHAT_LIMITS.historyMessages)) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.trim().slice(0, m.role === "user" ? CHAT_LIMITS.maxChars : 2000);
    if (!content) continue;
    out.push({ role: m.role, content });
  }
  // La conversación debe empezar y terminar con el usuario.
  while (out.length && out[0].role !== "user") out.shift();
  if (!out.length || out[out.length - 1].role !== "user") return null;
  return out;
}

export async function POST(req: Request) {
  const blocked = await limited(req, "chat");
  if (blocked) return blocked;

  let body: { messages?: unknown; turnstile?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const history = sanitize(body.messages);
  if (!history) return Response.json({ error: "Conversación inválida." }, { status: 400 });

  // Anti-bots: una verificación de Turnstile entrega un pase de 2 horas para el chat.
  let setCookie: string | undefined;
  if (turnstileEnabled() && !hasValidChatPass(req)) {
    if (!(await verifyTurnstile(body.turnstile))) {
      return Response.json({ error: "Verificación requerida.", code: "captcha" }, { status: 403 });
    }
    setCookie = issueChatPass();
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (ev: StreamEvent) => controller.enqueue(encoder.encode(JSON.stringify(ev) + "\n"));
      const provider = assistantProvider();

      if (!provider) {
        send({ type: "text", delta: FALLBACK_MESSAGE });
        send({ type: "done" });
        controller.close();
        return;
      }

      const now = new Date();
      const weekday = new Intl.DateTimeFormat("es-CO", { weekday: "long", timeZone: BUSINESS.timezone }).format(now);
      const system = systemPrompt();
      const context = dateContext(localDate(now), weekday, formatTime12(localTime(now)));
      const chars = system.length + context.length + history.reduce((sum, m) => sum + m.content.length, 0);

      const usage = await reserveUsage(clientIp(req), estimateTokens(chars), now);
      if (!usage.ok) {
        send({ type: "text", delta: LIMIT_MESSAGES[usage.reason] });
        send({ type: "done" });
        controller.close();
        return;
      }

      let emitted = 0;
      let tokens = 0;
      let failed = true;
      try {
        await provider.run({
          system,
          context,
          history,
          onText: (delta) => {
            emitted += delta.length;
            send({ type: "text", delta });
          },
          checkpoint: () => emitted,
          rewind: (to) => {
            emitted = to;
            send({ type: "rewind", to });
          },
          onStatus: (message) => send({ type: "status", message }),
          onUsage: (n) => {
            tokens += n;
          },
        });
        failed = false;
        send({ type: "done" });
      } catch (err) {
        console.error(`[chat:${provider.id}/${provider.model}]`, err instanceof Error ? err.message : err);
        try {
          send({ type: "error", message: FALLBACK_MESSAGE });
        } catch {
          // El visitante cerró la página.
        }
      } finally {
        await usage.settle(tokens, failed);
        try {
          controller.close();
        } catch {
          // Ya estaba cerrado.
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
      ...(setCookie ? { "Set-Cookie": setCookie } : {}),
    },
  });
}
