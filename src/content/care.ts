/**
 * Guías de cuidado de AMARA: facial (/cuidados) y corporal (/cuidados/corporal).
 *
 * Facial:
 * El antes, durante, después y qué esperar de cada ritual vive en services.ts:
 * todo servicio con `expect` aparece en la guía si además tiene foto aquí.
 */
import { BODY_CARE, MASSAGE_CARE, SERVICES, type Service } from "./services";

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

export type BodyGuide = {
  id: string;
  title: string;
  intro: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  preparation: string[];
  during: string[];
  aftercare: string[];
  aftercareWindow?: string;
  expect: string[];
  /** Servicios del catálogo que siguen estos cuidados. */
  services: Service[];
};

const byCategory = (...categories: Service["category"][]) => SERVICES.filter((s) => categories.includes(s.category));

/** Guía de cuidado corporal. El "durante" de masajes y moldeo resume los pasos del catálogo. */
export const BODY_GUIDES: BodyGuide[] = [
  {
    id: "masajes-y-aromaterapia",
    title: "Masajes relajantes y aromaterapia",
    intro: "Para los rituales con pindas de hierbas y con aceites esenciales, individuales o en pareja.",
    image: "/images/guia-masaje-manos.jpg",
    imageAlt: "Terapeuta dando un masaje suave en la palma de la mano",
    preparation: MASSAGE_CARE.preparation,
    during: [
      "Conversamos sobre tus tensiones, alergias y sensibilidad al calor.",
      "Si tu ritual lleva pindas, probamos contigo la temperatura antes de empezar.",
      "Recibes el masaje y terminamos con un cierre de relajación.",
    ],
    aftercare: MASSAGE_CARE.aftercare,
    expect: MASSAGE_CARE.expect,
    services: byCategory("aromaterapia", "parejas"),
  },
  {
    id: "drenaje-linfatico",
    title: "Drenaje linfático manual",
    intro: "Una maniobra muy suave y rítmica. Hace parte del Ritual Piel de Seda.",
    image: "/images/guia-drenaje.jpg",
    imageAlt: "Terapeuta con uniforme rosado realiza un masaje suave en la pierna de una clienta recostada",
    imagePosition: "71% 15%",
    preparation: [
      "Hidrátate bien: toma agua con regularidad durante el día.",
      "Piel limpia y ligera: ven sin cremas, aceites ni lociones pesadas en la zona a tratar.",
      "Ropa cómoda: usa prendas sueltas que no aprieten ni dejen marcas en la piel.",
      "Si es postoperatorio: trae la faja, espumas o tabla indicadas por tu cirujano y avísanos si notas cualquier cambio reciente en tus heridas, dolor inusual o fiebre.",
    ],
    during: [
      "Respira profundo y relájate: acompaña el masaje con respiraciones lentas y abdominales.",
      "Sin dolor ni morados: si sientes alguna molestia o presión incómoda en cualquier punto, dínoslo de inmediato para ajustarla.",
    ],
    aftercare: [
      "Continúa hidratándote: bebe agua durante el resto del día.",
      "Cuida tu alimentación: evita comidas muy saladas, embutidos o alcohol ese día, porque favorecen la retención de líquidos.",
      "Movimiento suave: una caminata ligera ayuda a mantener activa la circulación.",
      "Si es postoperatorio: colócate nuevamente la faja según las indicaciones médicas, evitando pliegues que puedan marcar la piel.",
    ],
    expect: ["Es normal notar un aumento temporal en las ganas de orinar y una sensación de mayor ligereza y desinflamación."],
    services: SERVICES.filter((s) => s.id === "piel-de-seda"),
  },
  {
    id: "reduccion-y-moldeo",
    title: "Rituales de reducción y moldeo",
    intro: "Para las sesiones con cavitación, radiofrecuencia o vacumterapia.",
    image: "/images/corporal-equipo.jpg",
    imageAlt: "Equipo de radiofrecuencia aplicado con gel durante una sesión",
    imagePosition: "13% 50%",
    preparation: BODY_CARE.preparation,
    during: [
      "Valoramos el tejido y tus antecedentes antes de encender cualquier equipo.",
      "Trabajamos la zona con los equipos de tu ritual: cavitación, radiofrecuencia o vacumterapia.",
      "Cerramos con recomendaciones de hidratación y hábitos para tu caso.",
    ],
    aftercare: BODY_CARE.aftercare,
    aftercareWindow: BODY_CARE.aftercareWindow,
    expect: BODY_CARE.expect,
    services: byCategory("corporal"),
  },
];

/** Enlaces a la guía que corresponde a un servicio. */
export function careGuideFor(service: Service): { label: string; href: string; medicalHref: string } | undefined {
  if (CARE_GUIDES.some((g) => g.service.id === service.id)) {
    return { label: "Ver la guía de cuidado facial", href: `/cuidados#${service.slug}`, medicalHref: "/cuidados#medico" };
  }
  const guide = BODY_GUIDES.findLast((g) => g.services.some((s) => s.id === service.id));
  return guide && { label: "Ver la guía de cuidado corporal", href: `/cuidados/corporal#${guide.id}`, medicalHref: "/cuidados/corporal#medico" };
}

export type MedicalInfo = {
  title: string;
  intro: string;
  signs: { title: string; text: string }[];
  urgent: { title: string; text: string };
  outro: string;
};

export const MEDICAL_SIGNS: MedicalInfo = {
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
  outro: "Si tienes cualquier duda sobre cómo va tu recuperación, pregúntale a Alma, nuestra asistente: está aquí para acompañarte.",
};

export const BODY_MEDICAL_SIGNS: MedicalInfo = {
  title: MEDICAL_SIGNS.title,
  intro: MEDICAL_SIGNS.intro,
  signs: [
    {
      title: "En la zona trabajada",
      text: "Dolor intenso que aumenta en lugar de ceder, enrojecimiento o calor que se extiende más allá de la zona, ampollas o quemaduras tras la radiofrecuencia, endurecimiento anormal o, si es postoperatorio, secreción con mal olor.",
    },
    {
      title: "Síntomas generales",
      text: "Fiebre, mareos persistentes o náuseas fuertes.",
    },
    {
      title: "Hinchazón repentina en una sola zona",
      text: "Si viene con dolor y enrojecimiento, puede ser una señal de alerta vascular. Busca atención médica lo más pronto posible; no lo dudes ni esperes a que pase.",
    },
    {
      title: "Zumbido persistente",
      text: "Si después de una sesión de cavitación el zumbido en los oídos no desaparece en unas horas o se acompaña de dolor.",
    },
  ],
  urgent: {
    title: MEDICAL_SIGNS.urgent.title,
    text: "Si presentas dificultad para respirar, dolor en el pecho, hinchazón súbita de labios o garganta, o ronchas en todo el cuerpo.",
  },
  outro: MEDICAL_SIGNS.outro,
};
