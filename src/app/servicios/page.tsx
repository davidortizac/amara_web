import type { Metadata } from "next";
import Link from "next/link";
import { AskAlmaButton } from "@/components/AskAlma";
import { Petals } from "@/components/Petals";
import { Reveal } from "@/components/Reveal";
import { ServiceCard } from "@/components/ServiceCard";
import { ArrowRight } from "@/components/icons";
import { BUSINESS } from "@/content/business";
import { PlanCard } from "@/components/PlanCard";
import { PLAN_HOW_TO, PLAN_LABELS, PLAN_TERMS, PLANS, type Plan } from "@/content/plans";
import { CATEGORY_INTROS, CATEGORY_LABELS, CATEGORY_ORDER, SERVICES } from "@/content/services";

export const metadata: Metadata = {
  title: `Precios de faciales y masajes en ${BUSINESS.city}`,
  alternates: { canonical: "/servicios" },
  description: `Precios de rituales faciales, aromaterapia, masajes en pareja y moldeo corporal en ${BUSINESS.city}, con planes de varias sesiones y reserva en línea.`,
};

const PLAN_ORDER: Plan["category"][] = ["facial", "corporal"];

export default function ServiciosPage() {
  return (
    <>
      <section className="bg-blush relative overflow-hidden pb-16 pt-36 md:pb-20 md:pt-44">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto max-w-4xl px-5 text-center md:px-8">
          <p className="eyebrow animate-fade-up">Catálogo de servicios 2026</p>
          <h1 className="mt-5 animate-fade-up text-5xl leading-[1] [animation-delay:120ms] md:text-7xl">
            Rituales para <span className="text-plum">cuerpo, piel y alma</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl animate-fade-up text-lg leading-relaxed text-ink-soft [animation-delay:240ms]">
            Todos nuestros precios son por sesión e incluyen los productos. Puedes reservar una experiencia o combinar
            varias en tu propio paquete.
          </p>
          <nav aria-label="Categorías" className="mt-10 flex animate-fade-up flex-wrap justify-center gap-2 [animation-delay:360ms]">
            {CATEGORY_ORDER.map((c) => (
              <a key={c} href={`#${c}`} className="rounded-full border border-wine-700/20 bg-white/60 px-5 py-2 text-sm text-wine-800 backdrop-blur transition-colors hover:border-mauve-500 hover:bg-white">
                {CATEGORY_LABELS[c]}
              </a>
            ))}
            <a href="#planes" className="rounded-full border border-wine-700/20 bg-white/60 px-5 py-2 text-sm text-wine-800 backdrop-blur transition-colors hover:border-mauve-500 hover:bg-white">
              Planes
            </a>
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-24 px-5 py-20 md:px-8">
        {CATEGORY_ORDER.map((cat) => {
          const items = SERVICES.filter((s) => s.category === cat);
          if (!items.length) return null;
          return (
            <section key={cat} id={cat} className="scroll-mt-28">
              <Reveal className="flex items-end justify-between gap-6 border-b border-sand-200 pb-5">
                <h2 className="text-4xl md:text-5xl">{CATEGORY_LABELS[cat]}</h2>
                <span className="text-sm text-ink-soft">{items.length} {items.length === 1 ? "experiencia" : "experiencias"}</span>
              </Reveal>
              {CATEGORY_INTROS[cat] && <p className="mt-5 max-w-3xl leading-relaxed text-ink-soft">{CATEGORY_INTROS[cat]}</p>}
              <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((s, i) => (
                  <Reveal key={s.id} delay={i * 120} className="h-full">
                    <ServiceCard service={s} priority={cat === CATEGORY_ORDER[0]} />
                  </Reveal>
                ))}
              </div>
            </section>
          );
        })}

        <section id="planes" className="scroll-mt-28">
          <Reveal className="border-b border-sand-200 pb-5">
            <h2 className="text-4xl md:text-5xl">Planes de varias sesiones</h2>
            <p className="mt-4 max-w-3xl leading-relaxed text-ink-soft">Constancia que se nota y se siente. {PLAN_HOW_TO}</p>
          </Reveal>
          {PLAN_ORDER.map((cat) => (
            <div key={cat} className="mt-12">
              <h3 className="text-3xl">{PLAN_LABELS[cat]}</h3>
              <p className="mt-2 text-sm text-ink-soft">{PLAN_TERMS[cat]}</p>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {PLANS.filter((p) => p.category === cat).map((p) => (
                  <PlanCard key={p.id} plan={p} />
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>

      <section className="px-5 md:px-8">
        <Reveal className="relative mx-auto flex max-w-6xl flex-col items-center gap-8 overflow-hidden rounded-[36px] bg-gradient-to-br from-wine-900 to-wine-800 px-8 py-14 text-center md:flex-row md:text-left">
          <Petals className="-right-20 -top-24 h-96 w-96 text-white/[0.06]" />
          <div className="relative flex-1">
            <h2 className="text-3xl !text-cream md:text-4xl">¿No sabes cuál elegir?</h2>
            <p className="mt-3 text-rose-100/85">Cuéntale a Alma qué necesitas y te recomendará la experiencia ideal, o arma tu paquete y cotiza al instante.</p>
          </div>
          <div className="relative flex flex-wrap justify-center gap-3">
            <AskAlmaButton className="btn btn-light" question="¿Qué experiencia me recomiendas?" />
            <Link href="/reservar" className="btn border border-mauve-300/50 text-cream hover:bg-white/5">
              Armar paquete <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
