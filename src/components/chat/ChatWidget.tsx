"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CHAT_LIMITS, SOCIAL } from "@/content/business";
import { ArrowUp, Close, GemHeart, SOCIAL_ICONS, Sparkle } from "../icons";
import { RichText } from "./RichText";
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from "../Turnstile";

type Msg = { role: "user" | "assistant"; content: string };

const WELCOME =
  "¡Hola! Soy **Alma**, tu anfitriona en AMARA. 🤍\n\nEstoy aquí para ayudarte a elegir tu experiencia ideal, resolver tus dudas sobre los tratamientos, cotizar y encontrar el horario perfecto para ti. ¿Qué te gustaría consentir hoy?";

const SUGGESTIONS = [
  "¿Qué experiencia me recomiendas para relajarme?",
  "Quiero cotizar un plan en pareja",
  "¿Qué horarios tienen esta semana?",
  "¿Qué planes tienen de moldeo corporal?",
];

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [nudge, setNudge] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setNudge(true), 6000);
    return () => clearTimeout(t);
  }, []);

  // La conversación vive solo en memoria: se conserva al navegar entre páginas
  // (el widget está en el layout) y se reinicia al refrescar o abrir una sesión nueva.
  const [hasOpened, setHasOpened] = useState(false);
  const openChat = useCallback(() => {
    setOpen(true);
    setHasOpened(true);
  }, []);

  // Anti-bots: el primer mensaje lleva un token de Turnstile y el servidor
  // responde con un pase de 2 horas; los siguientes mensajes ya no lo necesitan.
  const captchaRef = useRef<TurnstileHandle>(null);
  const tokenRef = useRef<string | null>(null);
  const passedRef = useRef(false);
  const waiters = useRef<((t: string | null) => void)[]>([]);
  const onToken = useCallback((t: string | null) => {
    tokenRef.current = t;
    if (t) waiters.current.splice(0).forEach((resolve) => resolve(t));
  }, []);
  const getToken = useCallback((): Promise<string | null> => {
    if (!TURNSTILE_SITE_KEY || passedRef.current) return Promise.resolve(null);
    if (tokenRef.current) return Promise.resolve(tokenRef.current);
    setStatus("Verificando la conexión…");
    return new Promise((resolve) => {
      waiters.current.push(resolve);
      setTimeout(() => resolve(null), 20_000);
    });
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || busy) return;
      const history: Msg[] = [...messages, { role: "user", content }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setInput("");
      setBusy(true);
      setStatus(null);

      const controller = new AbortController();
      abortRef.current = controller;
      let answer = "";
      const update = (value: string) =>
        setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: value }]);

      try {
        const turnstile = await getToken();
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history.filter((m) => m.content), turnstile }),
          signal: controller.signal,
        });
        if (turnstile) {
          tokenRef.current = null;
          captchaRef.current?.reset();
        }
        if (!res.ok || !res.body) {
          const err = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
          if (err?.code === "captcha") {
            passedRef.current = false;
            throw new Error("Necesitamos confirmar que eres una persona. Envía tu mensaje de nuevo, por favor.");
          }
          throw new Error(err?.error ?? "No pude responder en este momento.");
        }
        passedRef.current = true;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const ev = JSON.parse(line) as { type: string; delta?: string; message?: string; to?: number };
            if (ev.type === "text" && ev.delta) {
              answer += ev.delta;
              setStatus(null);
              update(answer.replace(/^\s+/, ""));
            } else if (ev.type === "rewind" && typeof ev.to === "number") {
              // El servidor reintenta tras un corte: se descarta el texto a medias.
              answer = answer.slice(0, ev.to);
              update(answer.replace(/^\s+/, ""));
            } else if (ev.type === "status" && ev.message) {
              setStatus(ev.message);
            } else if (ev.type === "error" && ev.message) {
              answer = (answer.trim() ? answer.trim() + "\n\n" : "") + ev.message;
              update(answer);
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          update(
            (answer.trim() ? answer.trim() + "\n\n" : "") +
              ((err as Error).message || "No pude responder en este momento. Intenta de nuevo, por favor."),
          );
        }
      } finally {
        setBusy(false);
        setStatus(null);
        abortRef.current = null;
      }
    },
    [busy, messages, getToken],
  );

  // Otras partes del sitio pueden abrir el chat con una pregunta: askAlma("...").
  useEffect(() => {
    const onAsk = (e: Event) => {
      const q = (e as CustomEvent<{ question?: string }>).detail?.question;
      openChat();
      if (q) setTimeout(() => send(q), 200);
    };
    window.addEventListener("amara:ask", onAsk);
    return () => window.removeEventListener("amara:ask", onAsk);
  }, [send, openChat]);

  const reset = () => {
    abortRef.current?.abort();
    setMessages([]);
  };

  const showSuggestions = messages.length === 0;

  return (
    <>
      {/* Botón flotante */}
      <div className={`fixed bottom-5 right-5 z-50 flex items-end gap-3 transition-all duration-500 md:bottom-7 md:right-7 ${open ? "pointer-events-none translate-y-4 opacity-0" : ""}`}>
        {nudge && !open && (
          <button
            type="button"
            onClick={openChat}
            className="card-glass mb-2 hidden max-w-[220px] animate-fade-up rounded-2xl rounded-br-sm px-4 py-3 text-left text-sm leading-snug text-wine-800 sm:block"
          >
            <span className="font-display text-base italic">Hola, soy Alma.</span>
            <br />
            ¿Te ayudo a elegir tu experiencia?
          </button>
        )}
        <button
          type="button"
          onClick={openChat}
          aria-label="Abrir asistente AMARA"
          className="group relative inline-flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-wine-700 to-plum text-cream shadow-[0_18px_40px_-12px_rgba(107,35,68,0.8)] transition-transform duration-500 hover:scale-105"
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-plum/30 [animation-duration:3s]" />
          <GemHeart className="relative h-8 w-8 text-gold-300" strokeWidth={2.4} />
        </button>
      </div>

      {/* Panel */}
      <section
        role="dialog"
        aria-label="Asistente AMARA"
        aria-hidden={!open}
        className={`fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] flex-col overflow-hidden rounded-t-[28px] bg-cream shadow-[0_30px_90px_-20px_rgba(42,14,27,0.55)] ring-1 ring-sand-200 transition-all duration-500 ease-[var(--ease-silk)] sm:inset-x-auto sm:bottom-7 sm:right-7 sm:h-[min(680px,calc(100dvh-4rem))] sm:w-[400px] sm:rounded-[28px] ${
          open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"
        }`}
      >
        <header className="relative overflow-hidden bg-gradient-to-br from-wine-800 via-wine-700 to-plum px-5 pb-5 pt-5 text-cream">
          <div className="flex items-center gap-3">
            <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-full border border-gold-300/50 bg-white/10">
              <GemHeart className="h-7 w-7 text-gold-300" strokeWidth={2.4} />
              <span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-wine-700 bg-emerald-400" />
            </span>
            <div className="flex-1">
              <p className="font-display text-2xl leading-none text-cream">Alma</p>
              <p className="mt-1 text-xs tracking-wide text-rose-100/80">Anfitriona virtual · AMARA</p>
            </div>
            {messages.length > 0 && (
              <button type="button" onClick={reset} className="rounded-full px-3 py-1.5 text-[0.65rem] uppercase tracking-[0.18em] text-rose-100/80 hover:bg-white/10">
                Nueva
              </button>
            )}
            <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar asistente" className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10">
              <Close className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto bg-rose-50 px-4 py-5" aria-live="polite">
          <Bubble role="assistant" content={WELCOME} />
          {showSuggestions && (
            <div className="flex flex-wrap gap-2 pl-1">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-full border border-gold-400/50 bg-white/70 px-3.5 py-2 text-left text-[0.82rem] text-wine-800 transition-colors hover:border-plum hover:bg-white"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {messages.map((m, i) =>
            m.content ? <Bubble key={i} role={m.role} content={m.content} /> : null,
          )}
          {busy && (status || !messages.at(-1)?.content) && (
            <div className="flex items-center gap-2 pl-1 text-sm text-ink-soft">
              <span className="flex gap-1">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-500" style={{ animationDelay: `${d * 150}ms` }} />
                ))}
              </span>
              <span className="italic">{status ?? "Alma está escribiendo…"}</span>
            </div>
          )}
        </div>

        {hasOpened && <Turnstile ref={captchaRef} invisible action="chat" onToken={onToken} className="flex justify-center bg-rose-50 empty:hidden" />}
        <form
          className="border-t border-sand-200 bg-white/80 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <div className="flex items-end gap-2 rounded-2xl border border-sand-200 bg-white p-1.5 pl-4 focus-within:border-gold-400">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={CHAT_LIMITS.maxChars}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder="Escribe tu pregunta…"
              aria-label="Mensaje para Alma"
              className="max-h-28 min-h-[40px] flex-1 resize-none bg-transparent py-2.5 focus-visible:outline-none text-[0.95rem] text-ink outline-none placeholder:text-[#b7a3aa]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Enviar"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-wine-700 to-plum text-cream transition-opacity disabled:opacity-35"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between px-1 text-[0.68rem] text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <Sparkle className="h-3 w-3 text-gold-500" /> Asistente con IA · puede cometer errores ·{" "}
              <a href="/privacidad" target="_blank" className="underline decoration-gold-400 underline-offset-2">
                Privacidad
              </a>
            </span>
            <span className="flex gap-2">
              {SOCIAL.map((s) => {
                const Icon = SOCIAL_ICONS[s.id];
                return (
                  <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="text-plum-soft hover:text-plum">
                    <Icon className="h-3.5 w-3.5" />
                  </a>
                );
              })}
            </span>
          </div>
        </form>
      </section>
    </>
  );
}

function Bubble({ role, content }: Msg) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-br from-wine-700 to-plum px-4 py-2.5 text-[0.93rem] leading-relaxed text-cream shadow-sm">
          {content}
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-2.5">
      <span className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-gold-400/40">
        <GemHeart className="h-4 w-4 text-gold-500" strokeWidth={2.6} />
      </span>
      <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-white px-4 py-3 text-[0.93rem] leading-relaxed text-ink shadow-[0_8px_24px_-18px_rgba(82,26,52,0.5)] ring-1 ring-sand-200/70">
        <RichText text={content} />
      </div>
    </div>
  );
}
