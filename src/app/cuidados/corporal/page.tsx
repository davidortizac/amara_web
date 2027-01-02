import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AskAlmaButton } from "@/components/AskAlma";
import { CareArticle, GUIDE_CHIP, GuideSwitch, MedicalSigns } from "@/components/CareGuide";
import { JsonLd } from "@/components/JsonLd";
import { Petals } from "@/components/Petals";
import { Reveal } from "@/components/Reveal";
import { ArrowRight, WhatsApp } from "@/components/icons";
import { whatsappLink } from "@/content/business";
import { BODY_GUIDES, BODY_MEDICAL_SIGNS } from "@/content/care";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Guía de cuidado corporal: masajes y moldeo",
  alternates: { canonical: "/cuidados/corporal" },
  description: "Qué hacer antes, durante y después de un masaje, un drenaje linfático o una sesión de cavitación y radiofrecuencia, qué esperar y cuándo ir al médico.",
};

export default function CuidadoCorporalPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([["Guía de cuidado facial", "/cuidados"], ["Guía de cuidado corporal", "/cuidados/corporal"]])} />
      <section className="bg-blush relative overflow-hidden pb-16 pt-32 md:pb-20 md:pt-40">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-40 -left-32 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <GuideSwitch current="/cuidados/corporal" />
            <p className="eyebrow animate-fade-up">El cuidado continúa en casa</p>
            <h1 className="mt-5 animate-fade-up text-5xl leading-[1] [animation-delay:120ms] md:text-7xl">
              Guía de <span className="text-plum">cuidado corporal</span>
            </h1>
            <p className="mt-7 max-w-xl animate-fade-up text-lg leading-relaxed text-ink-soft [animation-delay:240ms]">
              Tu cuerpo continúa respondiendo mucho después de salir de nuestra cabina. Esta guía reúne lo que necesitas saber
              para prepararte antes de tu sesión y cuidarte durante los días siguientes, con calma y seguridad.
            </p>
            <nav aria-label="Contenido de la guía" className="mt-9 flex animate-fade-up flex-wrap gap-2 [animation-delay:360ms]">
              {BODY_GUIDES.map((g) => (
                <a key={g.id} href={`#${g.id}`} className={GUIDE_CHIP}>
                  {g.title}
                </a>
              ))}
              <a href="#medico" className={GUIDE_CHIP}>
                Cuándo acudir al médico
              </a>
            </nav>
          </div>
          <div className="relative aspect-[1024/602] w-full overflow-hidden rounded-[32px] ring-1 ring-sand-200 lg:col-span-5 lg:aspect-square">
            <Image
              src="/images/guia-corporal.jpg"
              alt="Velas encendidas junto a dos tazas de cerámica y ramas verdes"
              fill
              priority
              sizes="(min-width: 1024px) 840px, 100vw"
              className="object-cover lg:object-[32%_50%]"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-5 py-20 md:px-8">
        {BODY_GUIDES.map(({ services, ...guide }) => (
          <CareArticle key={guide.id} {...guide}>
            <div>
              <p className="text-sm text-ink-soft">Rituales con estos cuidados</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {services.map((s) => (
                  <li key={s.id}>
                    <Link href={`/servicios/${s.slug}`} className="inline-block rounded-full border border-mauve-400/50 px-4 py-2 text-sm text-wine-800 transition-colors hover:border-plum hover:bg-rose-50">
                      {s.shortName}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {guide.id === "drenaje-linfatico" && (
              <p className="max-w-2xl leading-relaxed text-ink-soft">
                ¿Vienes de una cirugía? Necesitas la autorización de tu cirujano.{" "}
                <a href={whatsappLink("Hola AMARA, quiero consultar por drenaje linfático después de una cirugía.")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-wine-800 underline decoration-mauve-400 underline-offset-4 hover:text-plum">
                  <WhatsApp className="h-4 w-4" /> Consúltanos antes de reservar
                </a>
              </p>
            )}
          </CareArticle>
        ))}
        <MedicalSigns info={BODY_MEDICAL_SIGNS} whatsappText="Hola AMARA, tengo una duda sobre mi recuperación después de una sesión corporal." />
      </div>

      <section className="px-5 md:px-8">
        <Reveal className="relative mx-auto flex max-w-6xl flex-col items-center gap-8 overflow-hidden rounded-[36px] bg-gradient-to-br from-wine-900 to-wine-800 px-8 py-14 text-center md:flex-row md:text-left">
          <Petals className="-right-20 -top-24 h-96 w-96 text-white/[0.06]" />
          <div className="relative flex-1">
            <h2 className="text-3xl !text-cream md:text-4xl">¿Tu ritual es facial?</h2>
            <p className="mt-3 text-rose-100/85">La guía de cuidado facial explica cómo preparar tu piel y protegerla después de cada limpieza.</p>
          </div>
          <div className="relative flex flex-wrap justify-center gap-3">
            <Link href="/cuidados" className="btn btn-light">
              Guía de cuidado facial <ArrowRight className="h-4 w-4" />
            </Link>
            <AskAlmaButton className="btn border border-mauve-300/50 text-cream hover:bg-white/5" question="¿Cómo me preparo para mi ritual corporal?" />
          </div>
        </Reveal>
      </section>
    </>
  );
}
