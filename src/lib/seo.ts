import { BUSINESS, FAQS, SCHEDULE, SITE_URL, SOCIAL } from "@/content/business";
import type { Service } from "@/content/services";

const SPA_ID = `${SITE_URL}/#spa`;

/** Recorta sin partir palabras, para las descripciones de Google. */
export function excerpt(text: string, max = 158): string {
  if (text.length <= max) return text;
  return `${text.slice(0, text.lastIndexOf(" ", max - 1)).replace(/[\s,;:.]+$/, "")}…`;
}

/** El negocio. La dirección se agrega cuando sea pública (BUSINESS.address). */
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
    address: { "@type": "PostalAddress", addressCountry: "CO" },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: SCHEDULE.openTime,
      closes: SCHEDULE.lastStartTime,
    },
    sameAs: SOCIAL.map((s) => s.url),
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
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Servicios", item: `${SITE_URL}/servicios` },
        { "@type": "ListItem", position: 3, name: s.name, item: url },
      ],
    },
  ];
}

export function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}
