import Link from "next/link";
import { LogoMark } from "./LogoMark";

export function Logo({ tone = "plum", className = "h-16" }: { tone?: "plum" | "cream"; className?: string }) {
  return (
    <Link href="/" aria-label="AMARA, ir al inicio" className={`inline-block shrink-0 ${tone === "plum" ? "text-wine-800" : "text-cream"}`}>
      <LogoMark className={`w-auto transition-all duration-700 ease-[var(--ease-silk)] ${className}`} />
    </Link>
  );
}
