"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

/** Clave pública del sitio (se incrusta al compilar). Sin ella, el widget no se muestra. */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("No se pudo cargar la verificación"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export type TurnstileHandle = { reset: () => void };

/** "interactiva": la persona debe marcar la casilla. "bloqueada": no se puede verificar en este navegador. */
export type TurnstileState = "interactiva" | "bloqueada";

/**
 * Verificación anti-bots de Cloudflare. Cada token sirve una sola vez:
 * después de usarlo hay que llamar a `reset()` para obtener uno nuevo.
 */
export const Turnstile = forwardRef<
  TurnstileHandle,
  { onToken: (token: string | null) => void; onState?: (state: TurnstileState) => void; action: string; invisible?: boolean; className?: string }
>(function Turnstile({ onToken, onState, action, invisible = false, className }, ref) {
  const el = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const onStateRef = useRef(onState);

  useEffect(() => {
    onTokenRef.current = onToken;
    onStateRef.current = onState;
  }, [onToken, onState]);

  useImperativeHandle(ref, () => ({
    reset: () => {
      onTokenRef.current(null);
      if (widget.current && window.turnstile) window.turnstile.reset(widget.current);
    },
  }));

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !el.current) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !el.current || !window.turnstile) return;
        widget.current = window.turnstile.render(el.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          language: "es",
          theme: "light",
          size: "flexible",
          appearance: invisible ? "interaction-only" : "always",
          callback: (token: string) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(null),
          // Turnstile reintenta solo tras un error; aquí solo se descarta el token.
          "error-callback": () => onTokenRef.current(null),
          "before-interactive-callback": () => onStateRef.current?.("interactiva"),
          "timeout-callback": () => {
            if (widget.current) window.turnstile?.reset(widget.current);
          },
          "unsupported-callback": () => onStateRef.current?.("bloqueada"),
        });
      })
      .catch(() => {
        onTokenRef.current(null);
        onStateRef.current?.("bloqueada");
      });
    return () => {
      cancelled = true;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [action, invisible]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={el} className={className} />;
});
