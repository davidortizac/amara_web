/**
 * Guía de cuidado facial de AMARA (página /cuidados).
 * El antes, durante, después y qué esperar de cada ritual vive en services.ts:
 * todo servicio con `expect` aparece en la guía si además tiene foto aquí.
 */
import { SERVICES, type Service } from "./services";

const GUIDE_IMAGES: Record<string, { image: string; imageAlt: string }> = {
  "ritual-luminoso": { image: "/images/guia-luminoso.jpg", imageAlt: "Mascarilla facial rosada aplicada con brocha" },
  "purificacion-profunda": { image: "/images/guia-purificacion.jpg", imageAlt: "Extracción facial realizada con guantes" },
  "ritual-porcelana": { image: "/images/guia-porcelana.jpg", imageAlt: "Dispositivo de microagujas sobre la mejilla" },
};

export type CareGuide = { service: Service; image: string; imageAlt: string };

export const CARE_GUIDES: CareGuide[] = SERVICES.filter((s) => s.expect && GUIDE_IMAGES[s.id]).map((service) => ({
  service,
  ...GUIDE_IMAGES[service.id],
}));

export function hasCareGuide(serviceId: string): boolean {
  return CARE_GUIDES.some((g) => g.service.id === serviceId);
}

export const MEDICAL_SIGNS = {
  title: "¿Cuándo acudir al médico?",
  intro:
    "Las reacciones leves tras tu sesión suelen ceder poco a poco cada día. Sin embargo, tu bienestar es lo más importante: te recomendamos consultar a un médico si notas alguno de estos signos.",
  signs: [
    {
      title: "Si la zona parece estar irritándose o infectándose",
      text: "Dolor que aumenta en lugar de mejorar, enrojecimiento o calor que se extiende más allá de la zona tratada, hinchazón que crece, costras amarillentas, secreción o fiebre.",
    },
    {
      title: "Si tu piel reacciona de forma inusual",
      text: "Pequeñas ampollas agrupadas con líquido, picor intenso, una erupción fuera de la zona trabajada o bultos duros que no desaparecen con el paso de las semanas.",
    },
  ],
  urgent: {
    title: "Acude de inmediato a urgencias",
    text: "Si presentas dificultad para respirar, hinchazón repentina en labios, lengua o garganta, ronchas en todo el cuerpo acompañadas de mareo o cambios en tu visión.",
  },
  outro: "Si tienes cualquier duda sobre cómo va tu recuperación, escríbenos por WhatsApp: estamos aquí para acompañarte.",
};
