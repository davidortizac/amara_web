import Image from "next/image";
import Link from "next/link";
import type { Service } from "@/content/services";
import { formatCOP } from "@/lib/pricing";
import { formatDuration } from "@/lib/time";
import { ArrowRight, Clock, Users } from "./icons";

export function ServiceCard({ service, priority = false }: { service: Service; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_30px_70px_-45px_rgba(135,50,84,0.55)] ring-1 ring-sand-200/70 transition-all duration-700 ease-[var(--ease-silk)] hover:-translate-y-1.5 hover:shadow-[0_40px_80px_-40px_rgba(135,50,84,0.6)]">
      <Link href={`/servicios/${service.slug}`} className="relative block aspect-[4/3] overflow-hidden" tabIndex={-1} aria-hidden>
        <Image
          src={service.image}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-silk)] group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-wine-950/45 via-transparent to-transparent" />
        {service.badge && (
          <span className="absolute left-4 top-4 rounded-full bg-cream/90 px-3 py-1 text-[0.65rem] font-medium uppercase tracking-[0.22em] text-wine-800 backdrop-blur">
            {service.badge}
          </span>
        )}
        {service.guests === 2 && (
          <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-wine-900/60 px-3 py-1 text-[0.65rem] uppercase tracking-[0.2em] text-cream backdrop-blur">
            <Users className="h-3.5 w-3.5" /> Para dos
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-7">
        <h3 className="text-[1.65rem] leading-tight">
          <Link href={`/servicios/${service.slug}`} className="after:absolute after:inset-0">
            {service.name}
          </Link>
        </h3>
        <p className="mb-6 mt-3 text-sm leading-relaxed text-plum">{service.tagline}</p>
        <div className="mt-auto flex items-end justify-between gap-4 border-t border-sand-200 pt-5">
          <div className="space-y-1 text-sm text-ink-soft">
            <p className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-mauve-500" /> {formatDuration(service.durationMin)}
            </p>
            <p className="font-sans font-semibold text-2xl text-wine-800">{formatCOP(service.price)}</p>
          </div>
          <span className="relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-mauve-400/60 text-wine-700 transition-all duration-500 group-hover:bg-wine-700 group-hover:text-cream">
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </article>
  );
}
