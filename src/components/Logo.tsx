import Link from "next/link";
import { GemHeart } from "./icons";

export function Logo({ tone = "wine", size = "md" }: { tone?: "wine" | "cream"; size?: "md" | "lg" }) {
  const color = tone === "wine" ? "text-plum" : "text-cream";
  const big = size === "lg";
  return (
    <Link href="/" aria-label="AMARA, ir al inicio" className={`group inline-flex items-center gap-3 ${color}`}>
      <GemHeart
        className={`${big ? "h-11 w-11" : "h-8 w-8"} text-gold-500 transition-transform duration-700 group-hover:rotate-[-6deg]`}
        strokeWidth={2.2}
      />
      <span className="flex flex-col leading-none">
        <span className={`font-display ${big ? "text-4xl" : "text-[1.75rem]"} font-medium tracking-[0.02em]`}>Amara</span>
        <span className={`mt-1 text-[0.55rem] font-medium uppercase tracking-[0.42em] ${tone === "wine" ? "text-ink-soft" : "text-rose-200"}`}>
          conecta tu interior
        </span>
      </span>
    </Link>
  );
}
