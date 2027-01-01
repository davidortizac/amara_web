import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AskAlmaButton } from "@/components/AskAlma";
import { JsonLd } from "@/components/JsonLd";
import { CareText } from "@/components/CareText";
import { Petals } from "@/components/Petals";
import { Reveal } from "@/components/Reveal";
import { PlanCard } from "@/components/PlanCard";
import { ServiceCard } from "@/components/ServiceCard";
import { ArrowLeft, ArrowRight, Check, Clock, Diamond, Heart, Leaf, Shield, Sparkle, Users } from "@/components/icons";
import { PAYMENT, POLICIES, whatsappLink } from "@/content/business";
import { hasCareGuide } from "@/content/care";
import { PLAN_HOW_TO, PLAN_TERMS, plansFor } from "@/content/plans";
import { bookableOnline, professionalsFor } from "@/content/professionals";
import { getServiceBySlug, SERVICES } from "@/content/services";
import { formatCOP } from "@/lib/pricing";
import { excerpt, serviceJsonLd } from "@/lib/seo";
import { formatDuration } from "@/lib/time";

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(props: PageProps<"/servicios/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const s = getServiceBySlug(slug);
  if (!s) return {};
  const title = `${s.name.includes("·") ? s.shortName : s.name}: ${s.searchName}`;
  const description = excerpt(s.description);
  return {
    title,
    description,
    alternates: { canonical: `/servicios/${s.slug}` },
    openGraph: { type: "website", locale: "es_CO", siteName: "AMARA Spa", title, description, images: [{ url: s.image, alt: s.imageAlt }] },
  };
}

export default async function ServicePage(props: PageProps<"/servicios/[slug]">) {
  const { slug } = await props.params;
  const service = getServiceBySlug(slug);
  if (!service) notFound();

  const online = bookableOnline(service);
  const team = professionalsFor(service.skill);
  const plans = plansFor(service.id);
  // Primero los de la misma sección del catálogo.
  const others = SERVICES.filter((s) => s.id !== service.id)
    .sort((a, b) => Number(b.category === service.category) - Number(a.category === service.category))
    .slice(0, 3);

  const sections = [
    { title: "Qué incluye", icon: Sparkle, items: service.includes },
    { title: "Beneficios", icon: Leaf, items: service.benefits },
    { title: "Cómo prepararte", icon: Clock, items: service.preparation },
    { title: "Después de tu sesión", hint: service.aftercareWindow, icon: Diamond, items: service.aftercare },
    ...(service.expect ? [{ title: "Qué esperar en los próximos días", icon: Heart, items: service.expect }] : []),
  ];

  return (
    <>
      <JsonLd data={serviceJsonLd(service)} />
      <section className="bg-blush relative overflow-hidden pb-16 pt-32 md:pt-40">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-8 lg:grid-cols-2">
          <div>
            <Link href="/servicios" className="inline-flex items-center gap-2 text-sm text-ink-soft hover:text-plum">
              <ArrowLeft className="h-4 w-4" /> Todos los servicios
            </Link>
            {service.badge && <p className="eyebrow mt-8">{service.badge}</p>}
            <h1 className="mt-4 animate-fade-up text-5xl leading-[1.02] md:text-6xl">{service.name}</h1>
            <p className="mt-6 font-display text-2xl text-plum">{service.tagline}</p>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">{service.description}</p>
            <div className="mt-8 flex flex-wrap gap-3 text-sm">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-wine-800">
                <Clock className="h-4 w-4 text-mauve-500" /> {formatDuration(service.durationMin)}
              </span>
              {service.guests === 2 && (
                <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-wine-800">
                  <Users className="h-4 w-4 text-mauve-500" /> Para dos personas
                </span>
              )}
              <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 font-sans font-semibold text-lg text-wine-800">
                {formatCOP(service.price)}
              </span>
            </div>
            <div className="mt-10 flex flex-wrap gap-4">
              {online ? (
                <Link href={`/reservar?servicios=${service.id}`} className="btn btn-primary">
                  Reservar <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <a href={whatsappLink(`Hola AMARA, quiero reservar: ${service.name}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                  Reservar por WhatsApp
                </a>
              )}
              <AskAlmaButton question={`Tengo preguntas sobre ${service.name}.`} />
            </div>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
            <div className="arch absolute -inset-3 border border-mauve-400/60" />
            <div className="arch relative h-full overflow-hidden shadow-[0_50px_100px_-40px_rgba(135,50,84,0.6)]">
              <Image src={service.image} alt={service.imageAlt} fill priority sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {service.note && (
            <Reveal className="flex gap-4 rounded-3xl border border-mauve-400/50 bg-mauve-300/15 p-6">
              <Shield className="mt-0.5 h-6 w-6 shrink-0 text-mauve-600" />
              <p className="leading-relaxed text-wine-800">{service.note}</p>
            </Reveal>
          )}
          <div className="grid gap-6 md:grid-cols-2">
            {sections.map((sec, i) => (
              <Reveal key={sec.title} delay={(i % 2) * 100} className={`rounded-[28px] bg-white p-8 ring-1 ring-sand-200 ${i === 4 ? "md:col-span-2" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-100 text-plum">
                    <sec.icon className="h-5 w-5" />
                  </span>
                  <h2 className="text-2xl">
                    {sec.title}
                    {"hint" in sec && sec.hint && <span className="block font-sans text-sm tracking-normal text-ink-soft">{sec.hint}</span>}
                  </h2>
                </div>
                <ul className="mt-6 space-y-3">
                  {sec.items.map((it) => (
                    <li key={it} className="flex gap-3 leading-relaxed text-ink-soft">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-mauve-500" /> <CareText>{it}</CareText>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
          {hasCareGuide(service.id) && (
            <p className="flex flex-wrap gap-x-8 gap-y-3 px-2">
              <Link href={`/cuidados#${service.slug}`} className="text-wine-800 underline decoration-mauve-400 underline-offset-4 hover:text-plum">
                Ver la guía de cuidado facial
              </Link>
              <Link href="/cuidados#medico" className="text-wine-800 underline decoration-mauve-400 underline-offset-4 hover:text-plum">
                ¿Cuándo acudir al médico?
              </Link>
            </p>
          )}
          <Reveal className="rounded-[28px] bg-rose-50 p-8 ring-1 ring-rose-200">
            <h2 className="text-2xl">Antes de reservar, cuéntanos si…</h2>
            <p className="mt-2 text-sm text-ink-soft">Por tu bienestar, adaptamos o reprogramamos la sesión en estos casos:</p>
            <ul className="mt-5 grid gap-3 md:grid-cols-2">
              {service.contraindications.map((c) => (
                <li key={c} className="flex gap-3 text-ink-soft">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-plum-soft" /> {c}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-ink-soft">{POLICIES.health}</p>
          </Reveal>
        </div>

        <aside className="min-w-0 lg:col-span-4">
          <div className="sticky top-28 space-y-6">
            <Reveal className="rounded-[28px] bg-white p-8 shadow-[0_30px_70px_-45px_rgba(135,50,84,0.55)] ring-1 ring-sand-200">
              <p className="eyebrow">Tu inversión</p>
              <p className="mt-3 font-sans font-semibold text-5xl text-wine-800">{formatCOP(service.price)}</p>
              <p className="mt-2 text-sm text-ink-soft">
                {formatDuration(service.durationMin)} · {service.guests === 2 ? "precio por pareja" : "precio por persona"}
              </p>
              {service.minNoticeHours && (
                <p className="mt-2 text-sm text-ink-soft">Reserva con al menos {service.minNoticeHours} horas de antelación.</p>
              )}
              {online ? (
                <>
                  <Link href={`/reservar?servicios=${service.id}`} className="btn btn-primary mt-8 w-full">
                    Reservar esta experiencia
                  </Link>
                  <Link href={`/reservar?servicios=${service.id}&paquete=1`} className="btn btn-ghost mt-3 w-full">
                    Combinar con otro servicio
                  </Link>
                </>
              ) : (
                <a href={whatsappLink(`Hola AMARA, quiero reservar: ${service.name}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-8 w-full">
                  Reservar por WhatsApp
                </a>
              )}
              <div className="mauve-rule my-7" />
              <ul className="space-y-2 text-sm text-ink-soft">
                {PAYMENT.methods.map((m) => (
                  <li key={m.id}>
                    <span className="text-wine-800">{m.label}:</span> {m.detail}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={100} className="rounded-[28px] bg-white p-8 ring-1 ring-sand-200">
              <p className="eyebrow">Te atiende</p>
              <ul className="mt-5 space-y-4">
                {team.map((p) => (
                  <li key={p.id} className="flex items-center gap-4">
                    {p.photo ? (
                      <Image src={p.photo.mini} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-full object-cover ring-1 ring-mauve-400/60" />
                    ) : (
                      <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-mauve-400/60 bg-rose-50 font-display text-lg text-plum">
                        {p.initials}
                      </span>
                    )}
                    <span>
                      <span className="block font-display text-lg leading-tight text-wine-800">{p.name}</span>
                      <span className="text-xs text-ink-soft">Más de {p.years} años de experiencia</span>
                    </span>
                  </li>
                ))}
              </ul>
              {online && service.professionalsRequired === 2 && (
                <p className="mt-5 text-sm text-ink-soft">Esta experiencia se realiza con dos terapeutas al mismo tiempo.</p>
              )}
            </Reveal>
          </div>
        </aside>
      </section>

      {plans.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-20 md:px-8">
          <h2 className="text-4xl">Planes con este ritual</h2>
          <p className="mt-3 max-w-3xl text-ink-soft">{PLAN_HOW_TO} {PLAN_TERMS[plans[0].category]}</p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {plans.map((p) => (
              <PlanCard key={p.id} plan={p} />
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-5 md:px-8">
        <h2 className="text-4xl">También te puede encantar</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((s) => (
            <ServiceCard key={s.id} service={s} />
          ))}
        </div>
      </section>
    </>
  );
}
