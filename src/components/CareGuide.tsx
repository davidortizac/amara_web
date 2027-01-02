import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { whatsappLink } from "@/content/business";
import type { MedicalInfo } from "@/content/care";
import { CareText } from "./CareText";
import { Clock, Diamond, Leaf, Shield, Sparkle, WhatsApp } from "./icons";
import { Petals } from "./Petals";
import { Reveal } from "./Reveal";

export const GUIDE_CHIP =
  "rounded-full border border-wine-700/20 bg-white/60 px-5 py-2 text-sm text-wine-800 backdrop-blur transition-colors hover:border-mauve-500 hover:bg-white";

const GUIDES = [
  { href: "/cuidados", label: "Facial" },
  { href: "/cuidados/corporal", label: "Corporal" },
];

/** Selector para pasar de una guía a la otra, arriba en ambas páginas. */
export function GuideSwitch({ current }: { current: string }) {
  return (
    <nav aria-label="Guías de cuidado" className="mb-8 inline-flex animate-fade-up rounded-full bg-white/70 p-1 ring-1 ring-sand-200">
      {GUIDES.map((g) => (
        <Link
          key={g.href}
          href={g.href}
          aria-current={g.href === current ? "page" : undefined}
          className={`rounded-full px-6 py-2.5 text-sm transition-colors ${g.href === current ? "bg-plum text-cream" : "text-wine-800 hover:bg-rose-100"}`}
        >
          {g.label}
        </Link>
      ))}
    </nav>
  );
}

/** Antes, durante, después y qué esperar de un ritual, con su foto. */
export function CareArticle({
  id,
  title,
  intro,
  image,
  imageAlt,
  imagePosition,
  preparation,
  during,
  aftercare,
  aftercareWindow,
  expect,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  image: string;
  imageAlt: string;
  /** Encuadre en el recorte alto de escritorio (object-position). */
  imagePosition?: string;
  preparation: string[];
  during: string[];
  aftercare: string[];
  aftercareWindow?: string;
  expect: string[];
  /** Botones y enlaces al final. */
  children: ReactNode;
}) {
  const stages = [
    { title: "Antes de tu cita", icon: Clock, items: preparation },
    { title: "Durante tu ritual", icon: Sparkle, items: during },
    { title: "Después de tu cita", hint: aftercareWindow, icon: Diamond, items: aftercare },
    { title: "Qué esperar en los próximos días", icon: Leaf, items: expect },
  ];
  return (
    <article id={id} className="scroll-mt-28">
      <Reveal className="grid overflow-hidden rounded-[32px] bg-white ring-1 ring-sand-200 lg:grid-cols-[1fr_320px]">
        <div className="relative order-last overflow-hidden p-7 sm:p-10 lg:order-first">
          <Petals className="-left-28 -top-24 h-80 w-80 text-rose-50" />
          <div className="relative">
            <h2 className="text-4xl md:text-5xl">{title}</h2>
            {intro && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">{intro}</p>}
            <div className="mt-9 grid gap-x-12 gap-y-10 md:grid-cols-2">
              {stages.map((stage) => (
                <section key={stage.title}>
                  <h3 className="flex items-center gap-3 text-2xl text-plum">
                    <stage.icon className="h-5 w-5 shrink-0 text-mauve-500" />
                    <span>
                      {stage.title}
                      {stage.hint && <span className="block font-sans text-sm tracking-normal text-ink-soft">{stage.hint}</span>}
                    </span>
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {stage.items.map((it) => (
                      <li key={it} className="flex gap-3 leading-relaxed text-ink-soft">
                        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-plum-soft" />
                        <CareText>{it}</CareText>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">{children}</div>
          </div>
        </div>
        <div className="relative aspect-[4/3] lg:aspect-auto">
          <Image src={image} alt={imageAlt} fill sizes="(min-width: 1024px) 900px, 100vw" className="object-cover" style={{ objectPosition: imagePosition }} />
        </div>
      </Reveal>
    </article>
  );
}

/** Señales para consultar a un médico o ir a urgencias. */
export function MedicalSigns({ info, whatsappText }: { info: MedicalInfo; whatsappText: string }) {
  return (
    <section id="medico" className="scroll-mt-28">
      <Reveal className="grid overflow-hidden rounded-[32px] bg-rose-50 ring-1 ring-rose-200 lg:grid-cols-[1fr_320px]">
        <div className="order-last p-7 sm:p-10 lg:order-first">
          <h2 className="text-4xl md:text-5xl">{info.title}</h2>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-wine-800">{info.intro}</p>
          <div className={`mt-8 grid gap-8 ${info.signs.length % 2 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            {info.signs.map((s) => (
              <div key={s.title}>
                <h3 className="text-2xl text-plum">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-ink-soft">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex gap-4 rounded-3xl bg-wine-800 p-6 text-rose-100">
            <Shield className="mt-1 h-6 w-6 shrink-0 text-mauve-300" />
            <div>
              <h3 className="text-2xl !text-cream">{info.urgent.title}</h3>
              <p className="mt-2 leading-relaxed">{info.urgent.text}</p>
            </div>
          </div>
          <p className="mt-8 max-w-2xl leading-relaxed text-ink-soft">{info.outro}</p>
          <a href={whatsappLink(whatsappText)} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">
            <WhatsApp className="h-4 w-4" /> Escribir por WhatsApp
          </a>
        </div>
        <div className="relative aspect-[4/3] lg:aspect-auto">
          <Image src="/images/guia-estetoscopio.jpg" alt="Mano sosteniendo un estetoscopio" fill sizes="(min-width: 1024px) 320px, 100vw" className="object-cover object-[50%_4%] lg:object-center" />
        </div>
      </Reveal>
    </section>
  );
}
