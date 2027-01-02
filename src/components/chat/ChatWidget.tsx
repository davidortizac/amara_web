"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CHAT_LIMITS, SOCIAL, whatsappLink } from "@/content/business";
import { ArrowUp, Close, GemHeart, SOCIAL_ICONS, Sparkle } from "../icons";
import { RichText } from "./RichText";
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle, type TurnstileState } from "../Turnstile";

type Msg = { role: "user" | "assistant"; content: string; failed?: boolean };

/** Espera por la verificación silenciosa y, si hay que marcar la casilla, por la persona. */
const CAPTCHA_WAIT_MS = 25_000;
const CAPTCHA_INTERACTIVE_MS = 180_000;
const CAPTCHA_ERROR = `No pudimos completar la verificación de seguridad. Toca **Reintentar**, abre la página en otro navegador o [escríbenos por WhatsApp](${whatsappLink("Hola AMARA, quisiera información.")}) y te atendemos. 🤍`;

const WELCOME =
  "¡Hola! Soy **Alma**, tu anfitriona en AMARA. 🤍\n\nEstoy aquí para ayudarte a elegir tu experiencia ideal, resolver tus dudas sobre los tratamientos, cotizar y encontrar el horario perfecto para ti. ¿Qué te gustaría consentir hoy?";

const SUGGESTIONS = [
  "¿Qué experiencia me recomiendas para relajarme?",
  "Quiero cotizar un plan en pareja",
  "¿Qué horarios tienen esta semana?",
  "¿Qué planes tienen de moldeo corporal?",
];

export function ChatWidget() {
  const pathname = usePathname();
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
    const t = setTimeout(() => setNudge(true), 3000);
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
  // A algunas personas Turnstile les pide marcar una casilla: se les avisa y se
  // espera; al marcarla, el mensaje sale solo.
  const captchaRef = useRef<TurnstileHandle>(null);
  const tokenRef = useRef<string | null>(null);
  const spentRef = useRef(false);
  const passedRef = useRef(false);
  const stateRef = useRef<TurnstileState | null>(null);
  const waiterRef = useRef<{ done: (t: string | null) => void; extend: () => void } | null>(null);
  const [passed, setPassed] = useState(false);
  const [captchaKey, setCaptchaKey] = useState(0);
  const onToken = useCallback((t: string | null) => {
    tokenRef.current = t;
    if (!t) return;
    stateRef.current = null;
    waiterRef.current?.done(t);
  }, []);
  const onCaptchaState = useCallback((s: TurnstileState) => {
    stateRef.current = s;
    if (s === "interactiva") waiterRef.current?.extend();
    else waiterRef.current?.done(null);
  }, []);
  /** Token de un solo uso, o null si no se pudo verificar. */
  const getToken = useCallback((signal: AbortSignal): Promise<string | null> => {
    const take = (t: string | null) => {
      tokenRef.current = null;
      if (t) spentRef.current = true;
      return t;
    };
    if (tokenRef.current) return Promise.resolve(take(tokenRef.current));
    setPassed(false);
    setStatus("Verificando la conexión…");
    return new Promise((resolve) => {
      let timer = setTimeout(() => done(null), CAPTCHA_WAIT_MS);
      const done = (t: string | null) => {
        clearTimeout(timer);
        waiterRef.current = null;
        setStatus(null);
        resolve(take(t));
      };
      const extend = () => {
        clearTimeout(timer);
        timer = setTimeout(() => done(null), CAPTCHA_INTERACTIVE_MS);
        setStatus("Marca la casilla de aquí abajo y te respondo enseguida.");
      };
      waiterRef.current = { done, extend };
      signal.addEventListener("abort", () => done(null), { once: true });
      if (stateRef.current === "bloqueada") {
        // No cargó antes: se monta de nuevo por si la red ya lo permite.
        stateRef.current = null;
        spentRef.current = false;
        setCaptchaKey((k) => k + 1);
      } else if (spentRef.current) {
        spentRef.current = false;
        stateRef.current = null;
        captchaRef.current?.reset();
      } else if (stateRef.current === "interactiva") extend();
    });
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status, busy]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  const send = useCallback(
    async (text: string, previous: Msg[] = messages) => {
      const content = text.trim();
      if (!content || busy) return;
      const history: Msg[] = [...previous, { role: "user", content }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setInput("");
      setBusy(true);
      setStatus(null);

      const controller = new AbortController();
      abortRef.current = controller;
      let answer = "";
      const update = (value: string, failed = false) =>
        setMessages((m) => (controller.signal.aborted ? m : [...m.slice(0, -1), { role: "assistant", content: value, failed }]));

      try {
        const ask = (turnstile: string | null) =>
          fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              messages: history.filter((m) => m.content && !m.failed).map(({ role, content }) => ({ role, content })),
              turnstile,
            }),
            signal: controller.signal,
          });
        const verify = async () => {
          const token = await getToken(controller.signal);
          controller.signal.throwIfAborted();
          if (!token) throw new Error(CAPTCHA_ERROR);
          return token;
        };
        const needsToken = TURNSTILE_SITE_KEY && !passedRef.current;
        let res = await ask(needsToken ? await verify() : null);
        // El pase venció, el navegador no guarda cookies o el token caducó: se verifica una vez más, sin molestar.
        if (res.status === 403 && TURNSTILE_SITE_KEY) {
          passedRef.current = false;
          res = await ask(await verify());
        }
        if (!res.ok || !res.body) {
          const err = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
          throw new Error(err?.code === "captcha" ? CAPTCHA_ERROR : (err?.error ?? "No pude responder en este momento."));
        }
        passedRef.current = true;
        setPassed(true);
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
              update(answer, true);
            }
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          update(
            (answer.trim() ? answer.trim() + "\n\n" : "") +
              (err instanceof TypeError ? "Se perdió la conexión. Revisa tu internet e intenta de nuevo, por favor." : (err as Error).message),
            true,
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

  const retry = () => {
    const question = messages.at(-2);
    if (question?.role === "user") send(question.content, messages.slice(0, -2));
  };

  const showSuggestions = messages.length === 0;

  return (
    <>
      {/* Botón flotante */}
      <div className={`fixed bottom-5 right-5 z-50 flex items-end gap-3 transition-all duration-500 md:bottom-7 md:right-7 ${open ? "pointer-events-none translate-y-4 opacity-0" : ""}`}>
        {nudge && !hasOpened && (
          // Al reservar en el celular se oculta: taparía los botones del formulario.
          <div className={`relative mb-1 animate-fade-up ${pathname.startsWith("/reservar") ? "hidden sm:block" : ""}`}>
            <button
              type="button"
              onClick={openChat}
              className="block max-w-[min(240px,calc(100vw-7.25rem))] rounded-2xl rounded-br-sm bg-white py-3 pl-4 pr-10 text-left text-sm leading-snug text-wine-800 shadow-[0_18px_45px_-18px_rgba(107,35,68,0.6)] ring-1 ring-mauve-400/40 transition-colors hover:bg-rose-50"
            >
              <span className="font-display text-lg">Hola, soy Alma.</span>
              <br />
              ¿Te ayudo a elegir tu experiencia?
            </button>
            <button
              type="button"
              onClick={() => setNudge(false)}
              aria-label="Cerrar el mensaje de Alma"
              className="absolute right-0 top-0 inline-flex h-10 w-10 items-center justify-center text-ink-soft hover:text-plum"
            >
              <Close className="h-4 w-4" />
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={openChat}
          aria-label="Abrir asistente AMARA"
          className="group relative inline-flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-wine-700 to-wine-800 text-cream shadow-[0_18px_40px_-12px_rgba(107,35,68,0.8)] transition-transform duration-500 hover:scale-105"
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-plum/30 [animation-duration:3s]" />
          <GemHeart className="relative h-8 w-8 text-mauve-300" strokeWidth={2.4} />
        </button>
      </div>

      {/* Panel */}
      <section
        role="dialog"
        aria-label="Asistente AMARA"
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] flex-col overflow-hidden rounded-t-[28px] bg-cream shadow-[0_30px_90px_-20px_rgba(42,14,27,0.55)] ring-1 ring-sand-200 transition-all duration-500 ease-[var(--ease-silk)] sm:inset-x-auto sm:bottom-7 sm:right-7 sm:h-[min(680px,calc(100dvh-4rem))] sm:w-[400px] sm:rounded-[28px] ${
          open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"
        }`}
      >
        <header className="relative overflow-hidden bg-gradient-to-br from-wine-800 via-wine-700 to-plum px-5 pb-5 pt-5 text-cream">
          <div className="flex items-center gap-3">
            <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-full border border-mauve-300/50 bg-white/10">
              <GemHeart className="h-7 w-7 text-mauve-300" strokeWidth={2.4} />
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
                  className="rounded-full border border-mauve-400/50 bg-white/70 px-3.5 py-2 text-left text-[0.82rem] text-wine-800 transition-colors hover:border-plum hover:bg-white"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {messages.map((m, i) =>
            m.content ? <Bubble key={i} role={m.role} content={m.content} /> : null,
          )}
          {!busy && messages.at(-1)?.failed && (
            <button type="button" onClick={retry} className="ml-9 rounded-full border border-mauve-400/50 bg-white px-4 py-2 text-[0.82rem] text-wine-800 transition-colors hover:border-plum">
              Reintentar
            </button>
          )}
          {busy && (status || !messages.at(-1)?.content) && (
            <div className="flex items-center gap-2 pl-1 text-sm text-ink-soft">
              <span className="flex gap-1">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-mauve-500" style={{ animationDelay: `${d * 150}ms` }} />
                ))}
              </span>
              <span>{status ?? "Alma está escribiendo…"}</span>
            </div>
          )}
        </div>

        {hasOpened && <Turnstile key={captchaKey} ref={captchaRef} invisible action="chat" onToken={onToken} onState={onCaptchaState} className={`bg-rose-50 px-4 empty:hidden ${passed ? "hidden" : ""}`} />}
        <form
          className="border-t border-sand-200 bg-white/80 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <div className="flex items-end gap-2 rounded-2xl border border-sand-200 bg-white p-1.5 pl-4 focus-within:border-mauve-400">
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
              className="max-h-28 min-h-[40px] flex-1 resize-none bg-transparent py-2.5 focus-visible:outline-none text-[0.95rem] text-ink outline-none placeholder:text-[#a98a95]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Enviar"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-wine-700 to-wine-800 text-cream transition-opacity disabled:opacity-35"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between px-1 text-[0.68rem] text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <Sparkle className="h-3 w-3 text-mauve-500" /> Asistente con IA · puede cometer errores ·{" "}
              <a href="/privacidad" target="_blank" className="underline decoration-mauve-400 underline-offset-2">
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
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-br from-wine-700 to-wine-800 px-4 py-2.5 text-[0.93rem] leading-relaxed text-cream shadow-sm">
          {content}
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-2.5">
      <span className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-mauve-400/40">
        <GemHeart className="h-4 w-4 text-mauve-500" strokeWidth={2.6} />
      </span>
      <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-white px-4 py-3 text-[0.93rem] leading-relaxed text-ink shadow-[0_8px_24px_-18px_rgba(135,50,84,0.5)] ring-1 ring-sand-200/70">
        <RichText text={content} />
      </div>
    </div>
  );
}
