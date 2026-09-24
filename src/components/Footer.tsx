import Link from "next/link";
import { BUSINESS, HOURS_TEXT, SOCIAL, whatsappLink } from "@/content/business";
import { GoldDust } from "./GoldDust";
import { Logo } from "./Logo";
import { Clock, Mail, MapPin, SOCIAL_ICONS, WhatsApp } from "./icons";
import { TornEdge } from "./TornEdge";

export function Footer() {
  return (
    <footer className="relative mt-24 text-rose-100">
      <TornEdge className="text-wine-900" />
      <div className="relative overflow-hidden bg-wine-900">
        <GoldDust count={70} seed={11} className="opacity-40" />
        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 pb-12 pt-16 md:grid-cols-12 md:px-8">
          <div className="md:col-span-4">
            <Logo tone="cream" size="lg" />
            <p className="mt-6 max-w-sm leading-relaxed text-rose-100/75">
              Un refugio para reconectar contigo. Cada detalle está pensado para devolverte la calma y hacerte sentir profundamente especial.
            </p>
            <div className="mt-8 flex gap-3">
              {SOCIAL.map((s) => {
                const Icon = SOCIAL_ICONS[s.id];
                return (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${s.label} de AMARA`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold-400/40 text-gold-300 transition-all duration-500 hover:border-gold-300 hover:bg-gold-400/10 hover:text-cream"
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </a>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-3">
            <p className="eyebrow !text-gold-300">Explora</p>
            <ul className="mt-5 space-y-3">
              {[
                ["/servicios", "Servicios"],
                ["/reservar", "Reservar"],
                ["/mis-reservas", "Mis reservas"],
                ["/#experiencia", "La experiencia"],
                ["/#preguntas", "Preguntas frecuentes"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-rose-100/80 transition-colors hover:text-gold-300">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-5">
            <p className="eyebrow !text-gold-300">Visítanos</p>
            <ul className="mt-5 space-y-4 text-rose-100/80">
              <li className="flex gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" /> {HOURS_TEXT}
              </li>
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" /> {BUSINESS.address}
              </li>
              <li className="flex gap-3">
                <WhatsApp className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" />
                <a href={whatsappLink("Hola AMARA, quisiera información.")} target="_blank" rel="noopener noreferrer" className="hover:text-gold-300">
                  {BUSINESS.phoneDisplay}
                </a>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" />
                <a href={`mailto:${BUSINESS.email}`} className="hover:text-gold-300">
                  {BUSINESS.email}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="relative border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs tracking-wide text-rose-100/55 md:flex-row md:px-8">
            <p>© {new Date().getFullYear()} AMARA Spa · Todos los derechos reservados</p>
            <p className="flex gap-5">
              <Link href="/privacidad" className="hover:text-gold-300">Política de datos</Link>
              <Link href="/terminos" className="hover:text-gold-300">Términos</Link>
            </p>
            <p className="font-display text-sm italic text-gold-300/80">conecta tu interior</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
