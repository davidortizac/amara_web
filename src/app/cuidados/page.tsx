import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AskAlmaButton } from "@/components/AskAlma";
import { CareText } from "@/components/CareText";
import { Petals } from "@/components/Petals";
import { Reveal } from "@/components/Reveal";
import { ArrowRight, Clock, Diamond, Shield, Sparkle, Leaf, WhatsApp } from "@/components/icons";
import { whatsappLink } from "@/content/business";
import { CARE_GUIDES, MEDICAL_SIGNS } from "@/content/care";

export const metadata: Metadata = {
  title: "Guía de cuidado facial: antes y después de tu limpieza",
  alternates: { canonical: "/cuidados" },
  description: "Todo lo que necesitas saber antes, durante y después de tu limpieza facial: preparación, cuidados en casa, qué esperar y cuándo acudir al médico.",
};

const CHIP =
  "rounded-full border border-wine-700/20 bg-white/60 px-5 py-2 text-sm text-wine-800 backdrop-blur transition-colors hover:border-mauve-500 hover:bg-white";

export default function CuidadosPage() {
  return (
    <>
      <section className="bg-blush relative overflow-hidden pb-16 pt-32 md:pb-20 md:pt-40">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-40 -left-32 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow animate-fade-up">El cuidado continúa en casa</p>
            <h1 className="mt-5 animate-fade-up text-5xl leading-[1] [animation-delay:120ms] md:text-7xl">
              Guía de <span className="text-plum">cuidado facial</span>
            </h1>
            <p className="mt-7 max-w-xl animate-fade-up text-lg leading-relaxed text-ink-soft [animation-delay:240ms]">
              Queremos que tu piel reciba exactamente lo que necesita antes, durante y después de cada ritual. Aquí encuentras
              los pasos clave para protegerla, qué es normal sentir los próximos días y cuándo consultarnos o acudir a un
              especialista.
            </p>
            <nav aria-label="Contenido de la guía" className="mt-9 flex animate-fade-up flex-wrap gap-2 [animation-delay:360ms]">
              {CARE_GUIDES.map(({ service }) => (
                <a key={service.id} href={`#${service.slug}`} className={CHIP}>
                  {service.shortName}
                </a>
              ))}
              <a href="#medico" className={CHIP}>
                Cuándo acudir al médico
              </a>
            </nav>
          </div>
          {/* Recorte sobre crema de la portada de la guía: se funde con el fondo, sin marco. */}
          <div className="relative mx-auto aspect-[660/716] w-full max-w-sm lg:col-span-5 lg:max-w-none">
            <Image
              src="/images/guia-cuidado-facial.jpg"
              alt="Mujer sonriente con los ojos cerrados tocando su rostro"
              fill
              priority
              sizes="(min-width: 1024px) 490px, 384px"
              className="object-contain mix-blend-multiply [mask-image:linear-gradient(#000_78%,transparent)]"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-5 py-20 md:px-8">
        {CARE_GUIDES.map(({ service, image, imageAlt }) => {
          const stages = [
            { title: "Antes de tu cita", icon: Clock, items: service.preparation },
            { title: "Durante tu ritual", icon: Sparkle, items: service.includes },
            { title: "Después de tu cita", hint: service.aftercareWindow, icon: Diamond, items: service.aftercare },
            { title: "Qué esperar en los próximos días", icon: Leaf, items: service.expect ?? [] },
          ];
          return (
            <article key={service.id} id={service.slug} className="scroll-mt-28">
              <Reveal className="grid overflow-hidden rounded-[32px] bg-white ring-1 ring-sand-200 lg:grid-cols-[1fr_320px]">
                <div className="relative order-last overflow-hidden p-7 sm:p-10 lg:order-first">
                  <Petals className="-left-28 -top-24 h-80 w-80 text-rose-50" />
                  <div className="relative">
                    <h2 className="text-4xl md:text-5xl">{service.name}</h2>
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
                    <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                      <Link href={`/reservar?servicios=${service.id}`} className="btn btn-primary">
                        Reservar <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link href={`/servicios/${service.slug}`} className="text-wine-800 underline decoration-mauve-400 underline-offset-4 hover:text-plum">
                        Ver el ritual y sus contraindicaciones
                      </Link>
                    </div>
                  </div>
                </div>
                <div className="relative aspect-[4/3] lg:aspect-auto">
                  <Image src={image} alt={imageAlt} fill sizes="(min-width: 1024px) 320px, 100vw" className="object-cover" />
                </div>
              </Reveal>
            </article>
          );
        })}

        <section id="medico" className="scroll-mt-28">
          <Reveal className="grid overflow-hidden rounded-[32px] bg-rose-50 ring-1 ring-rose-200 lg:grid-cols-[1fr_320px]">
            <div className="order-last p-7 sm:p-10 lg:order-first">
              <h2 className="text-4xl md:text-5xl">{MEDICAL_SIGNS.title}</h2>
              <p className="mt-5 max-w-3xl text-lg leading-relaxed text-wine-800">{MEDICAL_SIGNS.intro}</p>
              <div className="mt-8 grid gap-8 md:grid-cols-2">
                {MEDICAL_SIGNS.signs.map((s) => (
                  <div key={s.title}>
                    <h3 className="text-2xl text-plum">{s.title}</h3>
                    <p className="mt-3 leading-relaxed text-ink-soft">{s.text}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8 flex gap-4 rounded-3xl bg-wine-800 p-6 text-rose-100">
                <Shield className="mt-1 h-6 w-6 shrink-0 text-mauve-300" />
                <div>
                  <h3 className="text-2xl !text-cream">{MEDICAL_SIGNS.urgent.title}</h3>
                  <p className="mt-2 leading-relaxed">{MEDICAL_SIGNS.urgent.text}</p>
                </div>
              </div>
              <p className="mt-8 max-w-2xl leading-relaxed text-ink-soft">{MEDICAL_SIGNS.outro}</p>
              <a href={whatsappLink("Hola AMARA, tengo una duda sobre mi recuperación después de un ritual facial.")} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">
                <WhatsApp className="h-4 w-4" /> Escribir por WhatsApp
              </a>
            </div>
            <div className="relative aspect-[4/3] lg:aspect-auto">
              <Image src="/images/guia-estetoscopio.jpg" alt="Mano sosteniendo un estetoscopio" fill sizes="(min-width: 1024px) 320px, 100vw" className="object-cover object-[50%_4%] lg:object-center" />
            </div>
          </Reveal>
        </section>
      </div>

      <section className="px-5 md:px-8">
        <Reveal className="relative mx-auto flex max-w-6xl flex-col items-center gap-8 overflow-hidden rounded-[36px] bg-gradient-to-br from-wine-900 to-wine-800 px-8 py-14 text-center md:flex-row md:text-left">
          <Petals className="-right-20 -top-24 h-96 w-96 text-white/[0.06]" />
          <div className="relative flex-1">
            <h2 className="text-3xl !text-cream md:text-4xl">¿Buscas los cuidados de otro ritual?</h2>
            <p className="mt-3 text-rose-100/85">La página de cada servicio explica cómo prepararte y qué hacer después de tu sesión.</p>
          </div>
          <div className="relative flex flex-wrap justify-center gap-3">
            <Link href="/servicios" className="btn btn-light">
              Ver servicios <ArrowRight className="h-4 w-4" />
            </Link>
            <AskAlmaButton className="btn border border-mauve-300/50 text-cream hover:bg-white/5" question="¿Cómo me preparo para mi ritual?" />
          </div>
        </Reveal>
      </section>
    </>
  );
}
