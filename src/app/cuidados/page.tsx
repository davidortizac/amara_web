import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AskAlmaButton } from "@/components/AskAlma";
import { CareArticle, GUIDE_CHIP, GuideSwitch, MedicalSigns } from "@/components/CareGuide";
import { JsonLd } from "@/components/JsonLd";
import { Petals } from "@/components/Petals";
import { Reveal } from "@/components/Reveal";
import { ArrowRight } from "@/components/icons";
import { CARE_GUIDES, MEDICAL_SIGNS } from "@/content/care";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Guía de cuidado facial: antes y después",
  alternates: { canonical: "/cuidados" },
  description: "Todo lo que necesitas saber antes, durante y después de tu limpieza facial: preparación, cuidados en casa, qué esperar y cuándo acudir al médico.",
};

export default function CuidadosPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([["Guía de cuidado facial", "/cuidados"]])} />
      <section className="bg-blush relative overflow-hidden pb-16 pt-32 md:pb-20 md:pt-40">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-40 -left-32 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <GuideSwitch current="/cuidados" />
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
                <a key={service.id} href={`#${service.slug}`} className={GUIDE_CHIP}>
                  {service.shortName}
                </a>
              ))}
              <a href="#medico" className={GUIDE_CHIP}>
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
        {CARE_GUIDES.map(({ service, image, imageAlt }) => (
          <CareArticle
            key={service.id}
            id={service.slug}
            title={service.name}
            image={image}
            imageAlt={imageAlt}
            preparation={service.preparation}
            during={service.includes}
            aftercare={service.aftercare}
            aftercareWindow={service.aftercareWindow}
            expect={service.expect ?? []}
          >
            <Link href={`/reservar?servicios=${service.id}`} className="btn btn-primary">
              Reservar <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href={`/servicios/${service.slug}`} className="text-wine-800 underline decoration-mauve-400 underline-offset-4 hover:text-plum">
              Ver el ritual y sus contraindicaciones
            </Link>
          </CareArticle>
        ))}

        <MedicalSigns info={MEDICAL_SIGNS} whatsappText="Hola AMARA, tengo una duda sobre mi recuperación después de un ritual facial." />
      </div>

      <section className="px-5 md:px-8">
        <Reveal className="relative mx-auto flex max-w-6xl flex-col items-center gap-8 overflow-hidden rounded-[36px] bg-gradient-to-br from-wine-900 to-wine-800 px-8 py-14 text-center md:flex-row md:text-left">
          <Petals className="-right-20 -top-24 h-96 w-96 text-white/[0.06]" />
          <div className="relative flex-1">
            <h2 className="text-3xl !text-cream md:text-4xl">¿Tu ritual es de masaje o corporal?</h2>
            <p className="mt-3 text-rose-100/85">La guía de cuidado corporal reúne el antes, durante y después de masajes, drenaje y moldeo.</p>
          </div>
          <div className="relative flex flex-wrap justify-center gap-3">
            <Link href="/cuidados/corporal" className="btn btn-light">
              Guía de cuidado corporal <ArrowRight className="h-4 w-4" />
            </Link>
            <AskAlmaButton className="btn border border-mauve-300/50 text-cream hover:bg-white/5" question="¿Cómo me preparo para mi ritual?" />
          </div>
        </Reveal>
      </section>
    </>
  );
}
