/**
 * Catálogo de servicios AMARA 2026.
 * Precios y duraciones tomados del catálogo oficial (docs/ejemplos).
 * Para agregar un servicio basta con añadir un objeto a `SERVICES`.
 */

export type ServiceCategory = "masajes" | "rituales" | "facial" | "bienestar-interior";

export type Service = {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: ServiceCategory;
  tagline: string;
  description: string;
  durationMin: number;
  /** Precio de lista en COP. */
  price: number;
  /** Personas atendidas en la sesión (el precio es por sesión, no por persona). */
  guests: 1 | 2;
  /** Profesionales simultáneos que requiere la sesión. */
  professionalsRequired: 1 | 2;
  /** Habilidad que debe tener el profesional (ver professionals.ts). */
  skill: Skill;
  image: string;
  imageAlt: string;
  includes: string[];
  benefits: string[];
  preparation: string[];
  aftercare: string[];
  contraindications: string[];
  /** Nota destacada (p. ej. requisitos de valoración). */
  note?: string;
  badge?: string;
};

export type Skill = "masaje" | "facial" | "sueroterapia";

export const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  masajes: "Masajes",
  rituales: "Rituales en pareja",
  facial: "Cuidado facial",
  "bienestar-interior": "Bienestar interior",
};

export const SERVICES: Service[] = [
  {
    id: "masaje-aceites",
    slug: "masaje-relajante-aceites-esenciales",
    name: "Masaje relajante con aceites esenciales",
    shortName: "Masaje relajante",
    category: "masajes",
    tagline: "Un viaje sensorial hacia la calma absoluta.",
    description:
      "Utilizamos exclusivas sinergias de aceites esenciales puros que funden la tensión muscular, equilibran tu energía y guían tu cuerpo hacia un estado de paz profunda.",
    durationMin: 90,
    price: 180_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "masaje",
    image: "/images/masaje-aceites.jpg",
    imageAlt: "Terapeuta realizando un masaje relajante de espalda con aceites esenciales",
    includes: [
      "Consulta breve para elegir tu sinergia de aceites",
      "Masaje de cuerpo completo con maniobras relajantes",
      "Aromaterapia y música ambiental",
      "Infusión de cortesía al finalizar",
    ],
    benefits: [
      "Libera la tensión muscular acumulada",
      "Reduce el estrés y mejora la calidad del sueño",
      "Equilibra la energía y el estado de ánimo",
    ],
    preparation: [
      "Llega 10 minutos antes para instalarte con calma.",
      "Evita comidas pesadas durante las 2 horas previas.",
      "Cuéntanos si tienes alergias a aceites, fragancias o frutos secos.",
      "Informa lesiones, cirugías recientes o si estás en embarazo.",
    ],
    aftercare: [
      "Hidrátate muy bien durante el resto del día.",
      "Si puedes, evita la ducha caliente inmediata para prolongar el efecto de los aceites.",
    ],
    contraindications: [
      "Fiebre o procesos infecciosos activos",
      "Lesiones o heridas abiertas en la zona a tratar",
      "Trombosis o problemas circulatorios no controlados",
    ],
    badge: "Favorito",
  },
  {
    id: "masaje-pareja",
    slug: "masaje-relajante-pareja-aceites-esenciales",
    name: "Masaje relajante en pareja con aceites esenciales",
    shortName: "Masaje en pareja",
    category: "rituales",
    tagline: "Compartan un momento de serenidad inquebrantable.",
    description:
      "Un masaje sincronizado diseñado para armonizar sus energías, aliviar el estrés acumulado y cultivar la conexión mutua en un ambiente de absoluta privacidad, confort y lujo.",
    durationMin: 90,
    price: 340_000,
    guests: 2,
    professionalsRequired: 2,
    skill: "masaje",
    image: "/images/masaje-pareja.jpg",
    imageAlt: "Pareja recibiendo un masaje relajante sincronizado a la luz de las velas",
    includes: [
      "Sala privada para dos",
      "Masaje sincronizado de cuerpo completo con dos terapeutas",
      "Sinergia de aceites esenciales elegida en pareja",
      "Infusión de cortesía para ambos",
    ],
    benefits: [
      "Alivia el estrés de ambos al mismo tiempo",
      "Fortalece la conexión y el tiempo de calidad",
      "Relajación muscular profunda",
    ],
    preparation: [
      "Lleguen 10 minutos antes para instalarse juntos.",
      "Eviten comidas pesadas durante las 2 horas previas.",
      "Infórmennos alergias, lesiones o embarazo de cualquiera de los dos.",
    ],
    aftercare: [
      "Hidrátense muy bien durante el resto del día.",
      "Regálense un momento tranquilo después de la sesión para prolongar la calma.",
    ],
    contraindications: [
      "Fiebre o procesos infecciosos activos",
      "Lesiones o heridas abiertas en la zona a tratar",
      "Trombosis o problemas circulatorios no controlados",
    ],
  },
  {
    id: "ritual-sensorial",
    slug: "masaje-pareja-ritual-sensorial",
    name: "Masaje relajante en pareja con ritual sensorial",
    shortName: "Ritual sensorial en pareja",
    category: "rituales",
    tagline: "La experiencia cumbre del bienestar compartido.",
    description:
      "Más que un masaje, es un ritual inmersivo que despierta cada sentido. Incluye aromaterapia personalizada, toques de calor y técnicas de relajación profunda para renovar tanto el cuerpo como el vínculo espiritual.",
    durationMin: 120,
    price: 420_000,
    guests: 2,
    professionalsRequired: 2,
    skill: "masaje",
    image: "/images/ritual-velas.jpg",
    imageAlt: "Ambiente de ritual con velas encendidas, rosas y toallas enrolladas",
    includes: [
      "Sala privada ambientada con velas y pétalos",
      "Aromaterapia personalizada para la pareja",
      "Masaje sincronizado con toques de calor",
      "Técnicas de relajación profunda",
      "Momento de conexión e infusión al finalizar",
    ],
    benefits: [
      "Experiencia inmersiva que despierta los cinco sentidos",
      "Relajación profunda de cuerpo y mente",
      "Ideal para aniversarios y celebraciones especiales",
    ],
    preparation: [
      "Lleguen 10 minutos antes para disfrutar el ritual sin prisa.",
      "Eviten comidas pesadas durante las 2 horas previas.",
      "Si celebran algo especial, cuéntennos al reservar para preparar un detalle.",
      "Infórmennos alergias (aromas, flores), lesiones o embarazo.",
    ],
    aftercare: [
      "Hidrátense muy bien durante el resto del día.",
      "Eviten actividad física intensa en las horas siguientes.",
    ],
    contraindications: [
      "Fiebre o procesos infecciosos activos",
      "Sensibilidad al calor o problemas circulatorios no controlados",
      "Lesiones o heridas abiertas en la zona a tratar",
    ],
    badge: "Experiencia cumbre",
  },
  {
    id: "sueroterapia",
    slug: "sueroterapia-intravenosa-revitalizante",
    name: "Sueroterapia intravenosa revitalizante",
    shortName: "Sueroterapia",
    category: "bienestar-interior",
    tagline: "Belleza y vitalidad celular desde tu interior.",
    description:
      "Apoyados en medicamentos biorreguladores de máxima calidad (Heel), esta terapia restablece tu energía activando la mitocondria, favorece una detoxificación profunda y fortalece el sistema inmune. Un tratamiento inmediato para un bienestar duradero.",
    durationMin: 60,
    price: 250_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "sueroterapia",
    image: "/images/sueroterapia.jpg",
    imageAlt: "Profesional de salud sosteniendo una bolsa de suero revitalizante",
    includes: [
      "Valoración previa y consentimiento informado",
      "Aplicación intravenosa con protocolos biorreguladores Heel",
      "Acompañamiento de personal de salud durante toda la sesión",
      "Espacio cómodo y tranquilo durante la infusión",
    ],
    benefits: [
      "Restablece la energía y la vitalidad",
      "Favorece la detoxificación del organismo",
      "Fortalece el sistema inmune",
    ],
    preparation: [
      "Come algo ligero entre 1 y 2 horas antes; no vengas en ayunas.",
      "Hidrátate bien el día anterior y el día de la sesión.",
      "Usa ropa cómoda con mangas fáciles de subir.",
      "Trae la lista de medicamentos que tomas y cuéntanos tus antecedentes médicos.",
    ],
    aftercare: [
      "Continúa hidratándote durante el día.",
      "Mantén una alimentación ligera y evita el alcohol en las 24 horas siguientes.",
      "Si notas enrojecimiento o molestia en la zona de aplicación, escríbenos.",
    ],
    contraindications: [
      "Embarazo o lactancia",
      "Insuficiencia renal o cardíaca",
      "Alergia conocida a alguno de los componentes",
    ],
    note:
      "Requiere valoración previa por nuestro personal de salud. El protocolo se ajusta a tu historia clínica.",
    badge: "Protocolos Heel",
  },
  {
    id: "limpieza-facial",
    slug: "limpieza-facial-revitalizante",
    name: "Limpieza facial revitalizante",
    shortName: "Limpieza facial",
    category: "facial",
    tagline: "Un respiro de pureza absoluto.",
    description:
      "Purificamos y renovamos la piel desde las capas más profundas mediante desmaquillado, exfoliación suave, vaporización y extracción experta. Finalizamos con alta frecuencia y mascarilla calmante para devolverle a tu rostro un aspecto luminoso, oxigenado y visiblemente renovado.",
    durationMin: 90,
    price: 180_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "facial",
    image: "/images/limpieza-facial.jpg",
    imageAlt: "Esteticista realizando una limpieza facial a una clienta relajada",
    includes: [
      "Diagnóstico de piel",
      "Desmaquillado y exfoliación suave",
      "Vaporización y extracción experta",
      "Alta frecuencia",
      "Mascarilla calmante e hidratación final",
    ],
    benefits: [
      "Piel más limpia, luminosa y oxigenada",
      "Poros visiblemente más refinados",
      "Textura más suave y uniforme",
    ],
    preparation: [
      "Ven preferiblemente sin maquillaje (si no es posible, nosotros lo retiramos).",
      "Suspende retinoides o exfoliantes fuertes 3 a 5 días antes.",
      "Evita depilar o rasurar el rostro las 24 horas previas.",
      "Cuéntanos si tienes piel sensible, acné activo o tratamientos dermatológicos.",
    ],
    aftercare: [
      "Usa protector solar y evita la exposición directa al sol por 48 horas.",
      "No te maquilles durante las 12 horas siguientes.",
      "Evita piscinas, sauna y exfoliantes durante 2 días.",
    ],
    contraindications: [
      "Quemaduras solares o heridas en el rostro",
      "Procesos infecciosos activos en la piel",
      "Tratamientos con isotretinoína en curso",
    ],
  },
];

export function getService(id: string): Service | undefined {
  return SERVICES.find((s) => s.id === id);
}

export function getServiceBySlug(slug: string): Service | undefined {
  return SERVICES.find((s) => s.slug === slug);
}
