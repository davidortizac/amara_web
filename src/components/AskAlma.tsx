"use client";

import type { ReactNode } from "react";
import { Sparkle } from "./icons";

/** Abre el asistente con una pregunta precargada. */
export function askAlma(question?: string) {
  window.dispatchEvent(new CustomEvent("amara:ask", { detail: { question } }));
}

export function AskAlmaButton({
  question,
  children,
  className = "btn btn-ghost",
}: {
  question?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <button type="button" className={className} onClick={() => askAlma(question)}>
      <Sparkle className="h-4 w-4" />
      {children ?? "Pregúntale a Alma"}
    </button>
  );
}
