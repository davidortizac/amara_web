import { BUSINESS } from "@/content/business";
import { limited } from "@/lib/api";
import { clientIp } from "@/lib/rate-limit";
import { hasValidChatPass, issueChatPass, turnstileEnabled, verifyTurnstile } from "@/lib/turnstile";
import { dateContext, systemPrompt } from "@/lib/assistant/prompt";
import { assistantProvider, type ChatTurn } from "@/lib/assistant/providers";
import { formatTime12, localDate, localTime } from "@/lib/time";

export const maxDuration = 60;

/** Eventos NDJSON que recibe el widget. */
type StreamEvent =
  | { type: "text"; delta: string }
  | { type: "status"; message: string }
  | { type: "rewind"; to: number }
  | { type: "done" }
  | { type: "error"; message: string };

const FALLBACK_MESSAGE = `En este momento no puedo responder por aquí. Escríbenos por WhatsApp al ${BUSINESS.phoneDisplay} y con gusto te atendemos, o reserva directamente en [Reservar](/reservar). 🤍`;

function sanitize(raw: unknown): ChatTurn[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 40) return null;
  const out: ChatTurn[] = [];
  for (const m of raw) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.trim().slice(0, 2000);
    if (!content) continue;
    out.push({ role: m.role, content });
  }
  // La conversación debe empezar y terminar con el usuario.
  while (out.length && out[0].role !== "user") out.shift();
  if (!out.length || out[out.length - 1].role !== "user") return null;
  return out.slice(-24);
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
    if (!(await verifyTurnstile(body.turnstile, clientIp(req)))) {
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
      let emitted = 0;
      try {
        await provider.run({
          system: systemPrompt(),
          context: dateContext(localDate(now), weekday, formatTime12(localTime(now))),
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
        });
        send({ type: "done" });
      } catch (err) {
        console.error(`[chat:${provider.id}/${provider.model}]`, err instanceof Error ? err.message : err);
        send({ type: "error", message: FALLBACK_MESSAGE });
      } finally {
        controller.close();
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
