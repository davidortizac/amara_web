import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

export function SectionHeading({
  eyebrow,
  title,
  children,
  align = "center",
  tone = "dark",
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  align?: "center" | "left";
  tone?: "dark" | "light";
}) {
  const center = align === "center";
  return (
    <Reveal className={`${center ? "mx-auto text-center" : ""} max-w-2xl`}>
      <p className={`eyebrow ${tone === "light" ? "!text-mauve-300" : ""}`}>{eyebrow}</p>
      <h2 className={`mt-4 text-4xl leading-[1.05] md:text-[3.4rem] ${tone === "light" ? "!text-cream" : ""}`}>{title}</h2>
      <div className={`mauve-rule mt-6 h-px w-24 ${center ? "mx-auto" : ""}`} />
      {children && (
        <p className={`mt-6 text-lg leading-relaxed ${tone === "light" ? "text-rose-100/85" : "text-ink-soft"}`}>{children}</p>
      )}
    </Reveal>
  );
}
