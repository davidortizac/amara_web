import { BUSINESS, FAQS, PLACE, SCHEDULE, SITE_URL, SOCIAL } from "@/content/business";
import type { Service } from "@/content/services";

const SPA_ID = `${SITE_URL}/#spa`;

/** Recorta sin partir palabras, para las descripciones de Google. */
export function excerpt(text: string, max = 158): string {
  if (text.length <= max) return text;
  return `${text.slice(0, text.lastIndexOf(" ", max - 1)).replace(/[\s,;:.]+$/, "")}…`;
}

/** El negocio. Solo lleva ciudad y barrio: la dirección exacta no es pública. */
export function spaJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": ["DaySpa", "BeautySalon"],
    "@id": SPA_ID,
    name: "AMARA Spa",
    slogan: BUSINESS.tagline,
    description: BUSINESS.description,
    url: SITE_URL,
    logo: `${SITE_URL}/logo-amara.svg`,
    image: `${SITE_URL}/images/compartir.jpg`,
    telephone: `+${BUSINESS.whatsapp}`,
    email: BUSINESS.email,
    currenciesAccepted: BUSINESS.currency,
    address: { "@type": "PostalAddress", addressLocality: PLACE, addressRegion: BUSINESS.region, addressCountry: "CO" },
    areaServed: { "@type": "City", name: BUSINESS.city },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: SCHEDULE.openTime,
      closes: SCHEDULE.lastStartTime,
    },
    sameAs: SOCIAL.map((s) => s.url),
  };
}

const BRAND_SUFFIX = " · AMARA Spa";
const TITLE_MAX = 60;

/** Lo que la gente busca primero ("limpieza facial profunda en Medellín"); la marca, si cabe sin que Google corte. */
export function serviceTitle(s: Service): string {
  const title = `${s.searchName[0].toUpperCase()}${s.searchName.slice(1)} en ${BUSINESS.city}`;
  return title.length + BRAND_SUFFIX.length <= TITLE_MAX ? title + BRAND_SUFFIX : title;
}

/** Descripción para Google: nombre del ritual y lugar, luego el texto del catálogo. */
export function serviceSummary(s: Service): string {
  return excerpt(`${s.shortName} en ${PLACE}. ${s.description}`);
}

/** Ruta de navegación: [nombre, ruta] desde el inicio. */
export function breadcrumbJsonLd(trail: [name: string, path: string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [["Inicio", ""], ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${path}` })),
  };
}

export function serviceJsonLd(s: Service) {
  const url = `${SITE_URL}/servicios/${s.slug}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: s.name,
      serviceType: s.searchName,
      description: s.description,
      url,
      image: `${SITE_URL}${s.image}`,
      provider: { "@id": SPA_ID, "@type": "DaySpa", name: "AMARA Spa", url: SITE_URL },
      offers: { "@type": "Offer", price: s.price, priceCurrency: BUSINESS.currency, url },
    },
    breadcrumbJsonLd([["Servicios", "/servicios"], [s.name, `/servicios/${s.slug}`]]),
  ] as const;
}

export function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}
