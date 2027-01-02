import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AskAlmaButton } from "@/components/AskAlma";
import { Petals } from "@/components/Petals";
import { JsonLd } from "@/components/JsonLd";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { ServiceCard } from "@/components/ServiceCard";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  Cup,
  Diamond,
  GemHeart,
  Heart,
  Leaf,
  Shield,
  SOCIAL_ICONS,
  Sparkle,
  MapPin,
} from "@/components/icons";
import { BUSINESS, FAQS, HOURS_TEXT, PLACE, SOCIAL, whatsappLink } from "@/content/business";
import { bookableOnline, PROFESSIONALS } from "@/content/professionals";
import { CATEGORY_ORDER, SERVICES } from "@/content/services";
import { formatCOP } from "@/lib/pricing";
import { faqJsonLd, spaJsonLd } from "@/lib/seo";
import { formatDuration } from "@/lib/time";

export const metadata: Metadata = {
  description: "Limpieza facial, aromaterapia, masajes en pareja y moldeo corporal con atención personalizada. Conoce los precios y reserva tu cita en AMARA Spa.",
  alternates: { canonical: "/" },
};

const PILLARS = [
  {
    icon: Leaf,
    title: "Bienestar consciente",
    text: "Aceites esenciales puros, hierbas, extractos botánicos y técnicas que respetan el ritmo natural de tu cuerpo.",
  },
  {
    icon: Heart,
    title: "Atención a tu medida",
    text: "Escuchamos lo que necesitas antes de empezar. Cada sesión se ajusta a ti: presión, aromas, música y ritmo.",
  },
  {
    icon: Shield,
    title: "Manos expertas",
    text: "Más de 5 años de experiencia en cosmetología y bienestar, y una valoración antes de cada tratamiento con aparatología.",
  },
];

const JOURNEY = [
  { icon: Calendar, title: "Reserva en minutos", text: "Elige tu experiencia y el horario que prefieras. La confirmación llega a tu correo al instante." },
  { icon: Cup, title: "Te recibimos", text: "Una bienvenida cálida, una infusión y un espacio sereno para que dejes el día afuera." },
  { icon: Sparkle, title: "Tu ritual", text: "Nos adaptamos a lo que tu cuerpo pide hoy. Tú solo respiras y te dejas cuidar." },
  { icon: Leaf, title: "Cuidado posterior", text: "Te llevas recomendaciones personalizadas para prolongar los beneficios en casa." },
];

export default function Home() {
  // El mínimo, para que la cifra sea cierta para cada persona del equipo.
  const minYears = Math.min(...PROFESSIONALS.map((p) => p.years));
  const featured = SERVICES.find((s) => s.id === "calma-compartida-completa")!;
  // Una experiencia por sección del catálogo; el resto está en /servicios.
  const highlights = CATEGORY_ORDER.map((c) => {
    const items = SERVICES.filter((s) => s.category === c);
    return items.find((s) => s.badge) ?? items[0];
  });

  return (
    <>
      <JsonLd data={[spaJsonLd(), faqJsonLd()]} />
      {/* HERO */}
      <section className="bg-blush relative overflow-hidden pb-20 pt-32 md:pb-28 md:pt-40">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 md:px-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="eyebrow animate-fade-up">Spa & bienestar integral en {BUSINESS.city}</p>
            <h1 className="mt-6 animate-fade-up text-[3.4rem] leading-[0.95] [animation-delay:120ms] sm:text-7xl lg:text-[5.6rem]">
              Conecta con
              <br />
              <span className="text-plum">tu interior</span>
            </h1>
            <p className="mt-8 max-w-xl animate-fade-up text-lg leading-relaxed text-ink-soft [animation-delay:240ms] md:text-xl">
              Rituales de relajación, moldeo corporal y renovación facial, creados para devolverte la calma, renovar
              tu energía y hacerte sentir especial desde el primer instante.
            </p>
            <div className="mt-10 flex animate-fade-up flex-wrap gap-4 [animation-delay:360ms]">
              <Link href="/reservar" className="btn btn-primary">
                Reservar mi experiencia <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/servicios" className="btn btn-ghost">
                Explorar servicios
              </Link>
            </div>
            <ul className="mt-12 flex animate-fade-up flex-wrap gap-x-8 gap-y-3 text-sm text-ink-soft [animation-delay:480ms]">
              <li className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-mauve-500" /> Lunes a viernes, 11 a. m. – 5 p. m.
              </li>
              <li className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-mauve-500" /> {PLACE}
              </li>
              <li className="inline-flex items-center gap-2">
                <Shield className="h-4 w-4 text-mauve-500" /> Atención personalizada
              </li>
              <li className="inline-flex items-center gap-2">
                <Diamond className="h-4 w-4 text-mauve-500" /> Aromaterapia botánica
              </li>
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:col-span-6 lg:max-w-none">
            <div className="relative mx-auto aspect-[4/5] w-[82%] lg:w-[70%]">
              <div className="arch absolute -inset-3 border border-mauve-400/60" />
              <div className="arch relative h-full w-full overflow-hidden shadow-[0_50px_100px_-40px_rgba(135,50,84,0.6)]">
                <Image
                  src="/images/rostro.jpg"
                  alt="Rostro sereno y luminoso después de un tratamiento AMARA"
                  fill
                  priority
                  sizes="(min-width: 1024px) 35vw, 80vw"
                  className="object-cover object-top"
                />
              </div>
            </div>
            <div className="card-glass absolute -left-1 bottom-10 w-56 animate-float rounded-3xl p-5 sm:left-0 lg:-left-4">
              <p className="eyebrow !text-[0.6rem]">Experiencia cumbre</p>
              <p className="mt-2 font-display text-xl leading-tight text-wine-800">{featured.shortName}</p>
              <p className="mt-2 text-sm text-ink-soft">
                {formatDuration(featured.durationMin)} · <span className="text-wine-700">{formatCOP(featured.price)}</span>
              </p>
            </div>
            <div className="card-glass absolute -right-1 top-8 flex animate-float items-center gap-3 rounded-2xl px-4 py-3 [animation-delay:1.5s] sm:right-2">
              <GemHeart className="h-8 w-8 text-mauve-500" strokeWidth={2.4} />
              <div>
                <p className="font-display text-2xl leading-none text-wine-800">{minYears}+</p>
                <p className="text-[0.7rem] uppercase tracking-[0.18em] text-ink-soft">años de experiencia</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MANIFIESTO */}
      <section className="relative py-24 md:py-32">
        <div className="mx-auto max-w-5xl px-5 text-center md:px-8">
          <Reveal>
            <GemHeart className="mx-auto h-10 w-10 text-mauve-500" strokeWidth={2} />
            <p className="mt-8 font-display text-3xl font-light leading-snug text-wine-800 md:text-5xl md:leading-[1.15]">
              “Cada visita es un ritual diseñado para ti. <span className="text-plum">Te escuchamos,</span> te cuidamos y te
              devolvemos a tu centro.”
            </p>
          </Reveal>
          <div className="mt-20 grid gap-10 text-left md:grid-cols-3">
            {PILLARS.map((p, i) => (
              <Reveal key={p.title} delay={i * 120} className="group rounded-[28px] border border-sand-200 bg-white/60 p-8 transition-colors duration-700 hover:border-mauve-400/60 hover:bg-white">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-plum transition-colors duration-700 group-hover:bg-wine-700 group-hover:text-mauve-300">
                  <p.icon className="h-6 w-6" />
                </span>
                <h2 className="mt-6 text-2xl">{p.title}</h2>
                <p className="mt-3 leading-relaxed text-ink-soft">{p.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* SERVICIOS */}
      <section id="servicios" className="relative bg-sand-100 py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <SectionHeading eyebrow="Catálogo 2026" title={<>Experiencias <span className="text-plum">de autor</span></>}>
            {SERVICES.length} rituales para relajarte, celebrar en pareja, renovar tu piel y cuidar tu figura. Elige uno, combínalos
            en una visita o conoce nuestros planes de varias sesiones.
          </SectionHeading>
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((s, i) => (
              <Reveal key={s.id} delay={(i % 3) * 120} className="h-full">
                <ServiceCard service={s} />
              </Reveal>
            ))}
            <Reveal delay={240} className="h-full sm:col-span-2">
              <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] bg-gradient-to-br from-wine-900 to-wine-800 p-8 text-cream">
                <Petals className="-right-20 -top-24 h-96 w-96 text-white/[0.06]" />
                <div className="relative">
                  <Sparkle className="h-8 w-8 text-mauve-300" />
                  <h3 className="mt-6 text-3xl !text-cream">Diseña tu propio ritual</h3>
                  <p className="mt-4 leading-relaxed text-rose-100/85">
                    Combina hasta cuatro experiencias en una misma visita. Te mostramos la cotización al instante, con los
                    precios de lista de cada servicio.
                  </p>
                </div>
                <Link href="/reservar" className="btn btn-light relative mt-10 self-start">
                  Armar mi paquete <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
          </div>
          <div className="mt-12 flex flex-wrap justify-center gap-4">
            <Link href="/servicios" className="btn btn-primary">
              Ver todo el catálogo <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/servicios#planes" className="btn btn-ghost">
              Planes de varias sesiones
            </Link>
          </div>
        </div>
      </section>

      {/* EXPERIENCIA */}
      <section id="experiencia" className="relative overflow-hidden py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 md:px-8 lg:grid-cols-2">
          <Reveal className="relative order-last lg:order-first">
            <div className="grid grid-cols-2 gap-5">
              <div className="arch relative mt-16 aspect-[3/5] overflow-hidden">
                <Image src="/images/ritual-toallas.jpg" alt="Toallas enrolladas, velas y pétalos preparados para un ritual" fill sizes="(min-width: 1024px) 25vw, 45vw" className="object-cover" />
              </div>
              <div className="arch relative aspect-[3/5] overflow-hidden">
                <Image src="/images/limpieza-facial.jpg" alt="Esteticista realizando una limpieza facial" fill sizes="(min-width: 1024px) 25vw, 45vw" className="object-cover" />
              </div>
            </div>
            <div className="card-glass absolute -bottom-6 left-1/2 w-[80%] -translate-x-1/2 rounded-3xl p-6 text-center">
              <p className="font-display text-2xl text-wine-800">Tu tiempo aquí es sagrado.</p>
              <p className="mt-1 text-sm text-ink-soft">Nunca programamos citas encima de otras: siempre hay pausa para preparar tu espacio.</p>
            </div>
          </Reveal>
          <div>
            <SectionHeading align="left" eyebrow="La experiencia AMARA" title={<>Tu visita, <span className="text-plum">paso a paso</span></>}>
              Desde que nos escribes hasta que regresas a casa, cuidamos cada detalle para que solo tengas que disfrutar.
            </SectionHeading>
            <ol className="mt-12 space-y-8">
              {JOURNEY.map((j, i) => (
                <Reveal as="li" key={j.title} delay={i * 100} className="flex gap-5">
                  <span className="relative flex shrink-0 flex-col items-center">
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-mauve-400/70 bg-white text-plum">
                      <j.icon className="h-5 w-5" />
                    </span>
                    {i < JOURNEY.length - 1 && <span className="mt-2 h-full w-px bg-gradient-to-b from-mauve-400/60 to-transparent" />}
                  </span>
                  <div className="pb-2">
                    <p className="text-xs uppercase tracking-[0.25em] text-mauve-600">Paso {i + 1}</p>
                    <h3 className="mt-1 text-2xl">{j.title}</h3>
                    <p className="mt-2 leading-relaxed text-ink-soft">{j.text}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* BANDA RITUAL */}
      <section className="relative">
        <div className="relative overflow-hidden bg-wine-900 py-24 md:py-28">
          <Image src="/images/ritual-velas.jpg" alt="" fill sizes="100vw" className="object-cover opacity-25" aria-hidden />
          <div className="absolute inset-0 bg-gradient-to-r from-wine-950 via-wine-900/85 to-wine-900/40" />
          <Petals className="-right-20 -top-24 h-96 w-96 text-white/[0.06]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-8 lg:grid-cols-2">
            <Reveal>
              <p className="eyebrow !text-mauve-300">Para compartir</p>
              <h2 className="mt-4 text-4xl leading-tight !text-cream md:text-6xl">
                Un ritual que despierta <span className="text-mauve-300">cada sentido</span>
              </h2>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-rose-100/85">
                {featured.description}
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                {bookableOnline(featured) ? (
                  <Link href={`/reservar?servicios=${featured.id}`} className="btn btn-light">
                    Reservar en pareja
                  </Link>
                ) : (
                  <a href={whatsappLink(`Hola AMARA, quiero reservar: ${featured.name}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-light">
                    Reservar por WhatsApp
                  </a>
                )}
                <Link href={`/servicios/${featured.slug}`} className="btn border border-mauve-300/50 text-cream hover:border-mauve-300 hover:bg-white/5">
                  Conocer el ritual
                </Link>
              </div>
            </Reveal>
            <Reveal delay={150} className="grid grid-cols-3 gap-4 text-center">
              {[
                [`${featured.durationMin}′`, "de ritual para dos"],
                ["60′", "de masaje de aromaterapia"],
                ["100%", "privado para ustedes"],
              ].map(([n, l]) => (
                <div key={l} className="rounded-3xl border border-mauve-300/25 bg-white/5 px-2 py-8 backdrop-blur sm:px-3">
                  <p className="font-display text-3xl text-mauve-300 sm:text-4xl md:text-5xl">{n}</p>
                  <p className="mt-2 text-[0.72rem] leading-relaxed text-rose-100/85 sm:text-sm">{l}</p>
                </div>
              ))}
            </Reveal>
          </div>
        </div>
      </section>

      {/* EQUIPO */}
      <section id="equipo" className="py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <SectionHeading eyebrow="Nuestro equipo" title={<>Manos que <span className="text-plum">saben cuidar</span></>}>
            Cada una de nuestras especialistas tiene {minYears} años o más de experiencia.
          </SectionHeading>
          <ul className="mt-16 flex flex-wrap justify-center gap-x-10 gap-y-16">
            {PROFESSIONALS.map((p, i) => (
              <li key={p.id} className="w-full md:w-[calc(50%-1.25rem)] lg:w-[calc(33.333%-1.75rem)]">
                <Reveal delay={i * 120} className="text-center">
                  <div className="relative mx-auto aspect-[4/5] w-full max-w-xs">
                    <div className="arch absolute -inset-3 border border-mauve-400/60" />
                    <div className="arch relative flex h-full items-center justify-center overflow-hidden bg-rose-100">
                      {p.photo ? (
                        <Image src={p.photo.src} alt={p.photo.alt} fill sizes="320px" className="object-cover" />
                      ) : (
                        <span className="font-display text-7xl text-plum">{p.initials}</span>
                      )}
                    </div>
                  </div>
                  <p className="eyebrow mt-10">{p.role}</p>
                  <h3 className="mt-3 text-3xl leading-tight">{p.name}</h3>
                  <p className="mt-2 text-sm text-mauve-600">{p.experience}</p>
                  <p className="mt-4 leading-relaxed text-ink-soft">{p.bio}</p>
                  <ul className="mt-6 flex flex-wrap justify-center gap-2">
                    {p.specialties.map((s) => (
                      <li key={s} className="rounded-full bg-rose-100 px-4 py-1.5 text-sm text-wine-800">
                        {s}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </li>
            ))}
          </ul>
          <div className="mt-14 text-center">
            <Link href="/reservar" className="btn btn-primary">
              Reservar mi cita <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PREGUNTAS */}
      <section id="preguntas" className="bg-blush relative overflow-hidden py-24 md:py-32">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 md:px-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading align="left" eyebrow="Resolvemos tus dudas" title={<>Preguntas <span className="text-plum">frecuentes</span></>}>
              ¿No encuentras lo que buscas? Alma, nuestra anfitriona virtual, te responde al instante sobre servicios,
              preparación, horarios y pagos.
            </SectionHeading>
            <Reveal delay={200} className="mt-10 flex flex-wrap gap-4">
              <AskAlmaButton className="btn btn-primary" question="Hola Alma, tengo una pregunta sobre los servicios." />
              <p className="flex items-center gap-2 text-sm text-ink-soft">
                <Clock className="h-4 w-4 text-mauve-500" /> {HOURS_TEXT}
              </p>
            </Reveal>
          </div>
          <div className="space-y-3 lg:col-span-7">
            {FAQS.map((f, i) => (
              <Reveal key={f.q} delay={i * 60}>
                <details className="group rounded-3xl bg-white/75 px-7 py-5 ring-1 ring-white backdrop-blur transition-colors open:bg-white">
                  <summary className="flex cursor-pointer items-center justify-between gap-6 font-medium text-wine-800">
                    {f.q}
                    <ChevronDown className="h-5 w-5 shrink-0 text-mauve-500 transition-transform duration-500 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 leading-relaxed text-ink-soft">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* REDES */}
      <section className="py-24 md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <SectionHeading align="left" eyebrow="Comunidad AMARA" title={<>Síguenos e <span className="text-plum">inspírate</span></>}>
              Rituales, consejos de bienestar, novedades y fechas especiales. Te esperamos en nuestras redes.
            </SectionHeading>
            <Reveal delay={120} className="flex flex-wrap gap-4 lg:justify-end">
              {SOCIAL.map((s) => {
                const Icon = SOCIAL_ICONS[s.id];
                return (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-w-0 max-w-full items-center gap-4 rounded-full border border-sand-200 bg-white py-2.5 pl-2.5 pr-6 transition-all duration-500 hover:border-mauve-400 hover:shadow-[0_20px_40px_-25px_rgba(135,50,84,0.5)]"
                  >
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-wine-700 to-wine-800 text-cream">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs uppercase tracking-[0.2em] text-ink-soft">{s.label}</span>
                      <span className="break-all font-medium text-wine-800">{s.handle}</span>
                    </span>
                  </a>
                );
              })}
            </Reveal>
          </div>
          <div className="mt-14 grid grid-cols-3 gap-3 md:grid-cols-6 md:gap-4">
            {["masaje-aceites", "rostro", "ritual-velas", "limpieza-facial", "masaje-pareja", "ritual-toallas"].map((img, i) => (
              <Reveal key={img} delay={i * 70} className="relative aspect-square overflow-hidden rounded-2xl">
                <Image src={`/images/${img}.jpg`} alt="" fill sizes="(min-width: 768px) 16vw, 33vw" className="object-cover transition-transform duration-[1.4s] hover:scale-110" />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="px-5 md:px-8">
        <Reveal className="bg-blush relative mx-auto max-w-6xl overflow-hidden rounded-[40px] px-6 py-20 text-center md:py-24">
          <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
          <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
          <div className="relative">
            <GemHeart className="mx-auto h-12 w-12 text-mauve-500" strokeWidth={2} />
            <h2 className="mx-auto mt-8 max-w-3xl text-4xl leading-tight md:text-6xl">
              Mereces una pausa. <span className="text-plum">Regálatela hoy.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-lg text-ink-soft">
              Reserva en línea en menos de dos minutos. La confirmación llega a tu correo al instante, lista para agregar a tu calendario.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <Link href="/reservar" className="btn btn-primary">
                Reservar ahora <ArrowRight className="h-4 w-4" />
              </Link>
              <AskAlmaButton question="Hola Alma, ¿me ayudas a elegir mi experiencia?">Que Alma me asesore</AskAlmaButton>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
