/**
 * Catálogo de servicios AMARA (edición diciembre de 2026).
 * Nombres, precios y descripciones: catálogo oficial (imágenes en docs/).
 * Preparación, cuidados y contraindicaciones: redacción propuesta, pendiente de
 * validar por el equipo (ver docs/procesos.md).
 * Para agregar un servicio basta con añadir un objeto a `SERVICES` y ejecutar
 * `npm run docs:procesos`. Los planes de varias sesiones están en plans.ts.
 */

export type ServiceCategory = "facial" | "aromaterapia" | "masajes" | "parejas" | "corporal";

export type Service = {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: ServiceCategory;
  tagline: string;
  description: string;
  durationMin: number;
  /** El catálogo no indica la duración: es una estimación por confirmar con el equipo. */
  durationEstimated?: boolean;
  /** Precio de lista en COP. */
  price: number;
  /** Personas atendidas en la sesión (el precio es por sesión, no por persona). */
  guests: 1 | 2;
  /** Profesionales simultáneos que requiere la sesión. */
  professionalsRequired: 1 | 2;
  /** Habilidad que debe tener el profesional (ver professionals.ts). */
  skill: Skill;
  /** Antelación mínima propia, si es mayor que la general (SCHEDULE.minNoticeHours). */
  minNoticeHours?: number;
  image: string;
  imageAlt: string;
  /** Desarrollo de la sesión, en orden. */
  includes: string[];
  benefits: string[];
  preparation: string[];
  aftercare: string[];
  contraindications: string[];
  /** Nota destacada (p. ej. requisitos de valoración). */
  note?: string;
  badge?: string;
};

export type Skill = "masaje" | "facial" | "corporal";

/** Orden y nombres de las secciones, como en el catálogo. */
export const CATEGORY_ORDER: ServiceCategory[] = ["facial", "aromaterapia", "masajes", "parejas", "corporal"];

export const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  facial: "Facial",
  aromaterapia: "Aromaterapia",
  masajes: "Relajantes",
  parejas: "Parejas",
  corporal: "Corporal",
};

export const CATEGORY_INTROS: Partial<Record<ServiceCategory, string>> = {
  facial: "Regálale a tu rostro una pausa de renovación. Cada protocolo está pensado según la necesidad real de tu piel.",
  aromaterapia: "Tacto terapéutico con hierbas, aceites esenciales puros y extractos botánicos para soltar tensiones y silenciar la mente.",
  parejas: "Compartir la calma multiplica el bienestar. Rituales para dos en cabina privada, con reserva mínima de 24 horas.",
  corporal: "Tecnología especializada según tu tipo de tejido. Los resultados varían según el tejido (grasa, líquido o flacidez) y se potencian con hidratación y buenos hábitos.",
};

/* Indicaciones compartidas por varios servicios. */

const FACIAL_PREPARATION = [
  "Ven preferiblemente sin maquillaje (si no es posible, nosotros lo retiramos).",
  "Suspende retinoides o exfoliantes fuertes 3 a 5 días antes.",
  "Evita depilar o rasurar el rostro las 24 horas previas.",
  "Cuéntanos si tienes piel sensible, acné activo o tratamientos dermatológicos.",
];
const FACIAL_CONTRAINDICATIONS = [
  "Quemaduras solares o heridas en el rostro",
  "Procesos infecciosos activos en la piel",
  "Tratamientos con isotretinoína en curso",
];

const HERBAL_CONTRAINDICATIONS = [
  "Alergia a hierbas, flores, especias o aceites esenciales",
  "Sensibilidad al calor o problemas circulatorios no controlados",
  "Fiebre, procesos infecciosos o heridas en la zona a tratar",
  "Embarazo sin autorización médica",
];
const CBD_CONTRAINDICATIONS = [
  "Embarazo o lactancia",
  "Alergia a la lavanda, al cannabis o a los aceites esenciales",
  "Tratamientos médicos en curso, sin consultar antes con tu médico",
  "Fiebre, procesos infecciosos o heridas en la zona a tratar",
];
const CBD_NOTE =
  "Usa extracto botánico de CBD de aplicación externa. Si tomas medicamentos o te hacen controles de sustancias, cuéntanos antes de reservar.";

const COUPLE_PREPARATION = [
  "Reserven con al menos 24 horas de antelación, para contar con ambas terapeutas.",
  "Lleguen 10 minutos antes para instalarse juntos.",
  "Eviten comidas pesadas durante las 2 horas previas.",
  "Infórmennos alergias, lesiones o embarazo de cualquiera de los dos.",
];
const COUPLE_AFTERCARE = [
  "Hidrátense muy bien durante el resto del día.",
  "Regálense un momento tranquilo después de la sesión para prolongar la calma.",
];

const BODY_PREPARATION = [
  "Hidrátate bien el día anterior y el día de la sesión.",
  "Evita comidas pesadas durante las 2 horas previas.",
  "Ven sin cremas ni aceites en la zona a tratar.",
  "Cuéntanos tus antecedentes médicos, cirugías e implantes antes de empezar.",
];
const BODY_AFTERCARE = [
  "Toma suficiente agua durante las 48 horas siguientes.",
  "Acompaña el proceso con alimentación balanceada y actividad física.",
  "Evita sauna y sol directo en la zona durante 24 horas.",
  "Un enrojecimiento leve es posible; si persiste o hay dolor, escríbenos.",
];
const BODY_CONTRAINDICATIONS = [
  "Embarazo o lactancia",
  "Marcapasos u otros implantes electrónicos o metálicos",
  "Enfermedad hepática, renal o cardíaca",
  "Trombosis, várices severas o uso de anticoagulantes",
  "Cáncer activo o en tratamiento",
  "Heridas, infecciones o cirugía reciente en la zona",
];
const BODY_NOTE =
  "Hacemos una valoración antes de usar aparatología. Los resultados varían según el tipo de tejido (grasa, líquido o flacidez) y se potencian con hidratación y buenos hábitos.";

export const SERVICES: Service[] = [
  /* ---------------------------- Facial ---------------------------- */
  {
    id: "ritual-luminoso",
    slug: "ritual-luminoso",
    name: "Ritual luminoso",
    shortName: "Ritual luminoso",
    category: "facial",
    tagline: "Frescura y vitalidad para tu piel.",
    description:
      "Limpieza superficial y suave para renovar tu piel, finalizada con mascarillas hidratantes y antioxidantes que te devuelven la frescura y vitalidad.",
    durationMin: 60,
    durationEstimated: true,
    price: 100_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "facial",
    image: "/images/facial-mascarilla.jpg",
    imageAlt: "Aplicación de una mascarilla facial hidratante con brocha",
    includes: [
      "Revisión del estado de tu piel",
      "Limpieza superficial y suave",
      "Mascarillas hidratantes y antioxidantes",
      "Recomendaciones de cuidado en casa",
    ],
    benefits: ["Piel fresca e hidratada", "Aspecto más luminoso", "Mantenimiento suave entre tratamientos más profundos"],
    preparation: FACIAL_PREPARATION,
    aftercare: [
      "Usa protector solar todos los días.",
      "Evita exfoliantes durante las 24 horas siguientes.",
    ],
    contraindications: FACIAL_CONTRAINDICATIONS,
  },
  {
    id: "purificacion-profunda",
    slug: "ritual-purificacion-profunda",
    name: "Ritual purificación profunda",
    shortName: "Purificación profunda",
    category: "facial",
    tagline: "Limpieza a fondo, a la medida de tu piel.",
    description:
      "Limpieza con extracción detallada e hidratación personalizada, potenciada con aparatología según tu necesidad.",
    durationMin: 90,
    durationEstimated: true,
    price: 160_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "facial",
    image: "/images/limpieza-facial.jpg",
    imageAlt: "Esteticista realizando una limpieza facial a una clienta relajada",
    includes: [
      "Revisión del estado de tu piel",
      "Limpieza profunda",
      "Extracción detallada",
      "Aparatología según tu necesidad",
      "Hidratación personalizada",
    ],
    benefits: ["Piel más limpia y oxigenada", "Poros visiblemente más refinados", "Textura más suave y uniforme"],
    preparation: FACIAL_PREPARATION,
    aftercare: [
      "Usa protector solar y evita la exposición directa al sol por 48 horas.",
      "No te maquilles durante las 12 horas siguientes.",
      "Evita piscinas, sauna y exfoliantes durante 2 días.",
    ],
    contraindications: FACIAL_CONTRAINDICATIONS,
    badge: "Esencial",
  },
  {
    id: "ritual-porcelana",
    slug: "ritual-porcelana",
    name: "Ritual Porcelana",
    shortName: "Ritual Porcelana",
    category: "facial",
    tagline: "Textura y uniformidad, sesión a sesión.",
    description:
      "Limpieza profunda seguida de microagujas con principios activos que promueven la recuperación de tu piel, mejorando su textura y uniformidad.",
    durationMin: 90,
    durationEstimated: true,
    price: 250_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "facial",
    image: "/images/facial-porcelana.jpg",
    imageAlt: "Rostro sereno durante un tratamiento facial",
    includes: [
      "Valoración de tu piel y resolución de dudas",
      "Limpieza profunda",
      "Microagujas con principios activos",
      "Cierre calmante y protección de la piel",
    ],
    benefits: ["Mejora la textura de la piel", "Tono más uniforme", "Ayuda a atenuar la apariencia de marcas"],
    preparation: [
      ...FACIAL_PREPARATION,
      "Ven sin quemaduras de sol ni bronceado reciente.",
      "Si sueles tener herpes labial o tomas anticoagulantes, avísanos antes de reservar.",
    ],
    aftercare: [
      "Es normal un enrojecimiento leve durante 24 a 48 horas.",
      "No te maquilles ni toques la zona durante 24 horas.",
      "Usa protector solar a diario y evita el sol directo por una semana.",
      "Evita retinoides, exfoliantes, piscina, sauna y ejercicio intenso los días que te indiquemos.",
      "Si notas dolor, pus o inflamación que aumenta, consulta a un médico y escríbenos.",
    ],
    contraindications: [
      "Embarazo o lactancia",
      "Acné inflamatorio, herpes o infecciones activas en el rostro",
      "Tendencia a cicatrices queloides",
      "Anticoagulantes o trastornos de coagulación",
      "Isotretinoína en curso o reciente (últimos 6 meses)",
      "Alergia a alguno de los principios activos",
    ],
    note: "Usa microagujas, por lo que requiere valoración previa. Si tu piel no está lista ese día, adaptamos la sesión o la reprogramamos.",
  },

  /* ------------------------- Aromaterapia ------------------------- */
  {
    id: "ritual-herbolario",
    slug: "ritual-herbolario",
    name: "Ritual herbolario",
    shortName: "Ritual herbolario",
    category: "aromaterapia",
    tagline: "El calor de las hierbas que abraza.",
    description:
      "Masaje con pindas: saquitos de tela calientes rellenos de hierbas aromáticas, flores y especias. El calor suave y los aceites que liberan relajan los músculos tensos, estimulan la circulación y brindan una sensación envolvente de paz y calidez.",
    durationMin: 60,
    price: 160_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "masaje",
    image: "/images/aromaterapia-lavanda.jpg",
    imageAlt: "Flores de lavanda y hierbas aromáticas frescas",
    includes: [
      "Conversación breve sobre tensiones, alergias y sensibilidad al calor",
      "Prueba de temperatura de las pindas",
      "Masaje con pindas de hierbas, flores y especias",
      "Cierre de relajación",
    ],
    benefits: ["Relaja los músculos tensos", "Estimula la circulación", "Sensación envolvente de paz y calidez"],
    preparation: [
      "Llega 10 minutos antes para instalarte con calma.",
      "Evita comidas pesadas durante las 2 horas previas.",
      "Cuéntanos si tienes alergia a hierbas, flores, especias o aceites.",
    ],
    aftercare: [
      "Hidrátate muy bien durante el resto del día.",
      "Evita cambios bruscos de temperatura después de la sesión.",
    ],
    contraindications: HERBAL_CONTRAINDICATIONS,
  },
  {
    id: "pura-calma",
    slug: "ritual-pura-calma",
    name: "Ritual pura calma",
    shortName: "Pura calma",
    category: "aromaterapia",
    tagline: "Lavanda y CBD para soltar el día.",
    description:
      "Una experiencia de relajación superior que combina maniobras suaves y descontracturantes con aceite esencial de lavanda y extracto botánico de CBD. Ideal cuando acumulas estrés o fatiga muscular y quieres descansar mejor.",
    durationMin: 60,
    price: 170_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "masaje",
    image: "/images/aromaterapia-manos.jpg",
    imageAlt: "Masaje de manos junto a una vela encendida y flores",
    includes: [
      "Conversación breve sobre tensiones, alergias y medicamentos",
      "Masaje con maniobras suaves y descontracturantes",
      "Aceite esencial de lavanda y extracto botánico de CBD",
      "Cierre de relajación",
    ],
    benefits: ["Ayuda a liberar el estrés acumulado", "Alivia la sensación de fatiga muscular", "Favorece el descanso"],
    preparation: [
      "Llega 10 minutos antes para instalarte con calma.",
      "Evita comidas pesadas durante las 2 horas previas.",
      "Cuéntanos qué medicamentos tomas y si tienes alergias.",
    ],
    aftercare: [
      "Hidrátate muy bien durante el resto del día.",
      "Si puedes, reserva la tarde o la noche para descansar.",
    ],
    contraindications: CBD_CONTRAINDICATIONS,
    note: CBD_NOTE,
  },

  /* -------------------------- Relajantes --------------------------
   * La página 05 del catálogo (Relajantes) no se ha recibido: se conserva el
   * masaje del catálogo anterior hasta tenerla. */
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
  /* ---------------------------- Parejas ---------------------------- */
  {
    id: "hechizo-herbal",
    slug: "ritual-hechizo-herbal-pareja",
    name: "Ritual hechizo herbal en pareja",
    shortName: "Hechizo herbal",
    category: "parejas",
    tagline: "Pindas calientes para soltar juntos.",
    description:
      "Masaje para dos con pindas: saquitos de tela calientes rellenos de hierbas aromáticas, flores y especias. El calor suave y los aceites que liberan relajan los músculos tensos y brindan una sensación envolvente de paz y calidez.",
    durationMin: 60,
    durationEstimated: true,
    price: 160_000,
    guests: 2,
    professionalsRequired: 2,
    skill: "masaje",
    minNoticeHours: 24,
    image: "/images/pareja-calma.jpg",
    imageAlt: "Pareja recibiendo un masaje relajante en cabina privada",
    includes: [
      "Cabina privada para dos",
      "Prueba de temperatura de las pindas",
      "Masaje simultáneo con pindas y dos terapeutas",
      "Cierre de relajación",
    ],
    benefits: ["Suelten tensiones al mismo tiempo", "Relaja los músculos y estimula la circulación", "Tiempo de conexión sin ruido"],
    preparation: COUPLE_PREPARATION,
    aftercare: COUPLE_AFTERCARE,
    contraindications: HERBAL_CONTRAINDICATIONS,
  },
  {
    id: "calma-compartida",
    slug: "ritual-calma-compartida-pareja",
    name: "Ritual calma compartida en pareja",
    shortName: "Calma compartida",
    category: "parejas",
    tagline: "Lavanda y CBD, a dos ritmos.",
    description:
      "Una experiencia de relajación superior para dos que combina maniobras suaves y descontracturantes con aceite esencial de lavanda y extracto botánico de CBD. Ideal cuando ambos acumulan estrés o fatiga muscular y quieren descansar mejor.",
    durationMin: 60,
    durationEstimated: true,
    price: 170_000,
    guests: 2,
    professionalsRequired: 2,
    skill: "masaje",
    minNoticeHours: 24,
    image: "/images/masaje-pareja.jpg",
    imageAlt: "Pareja recibiendo un masaje relajante a la luz de las velas",
    includes: [
      "Cabina privada para dos",
      "Masaje simultáneo con dos terapeutas",
      "Aceite esencial de lavanda y extracto botánico de CBD",
      "Cierre de relajación",
    ],
    benefits: ["Ayuda a liberar el estrés de ambos", "Alivia la sensación de fatiga muscular", "Favorece el descanso"],
    preparation: COUPLE_PREPARATION,
    aftercare: COUPLE_AFTERCARE,
    contraindications: CBD_CONTRAINDICATIONS,
    note: CBD_NOTE,
  },
  {
    id: "calma-compartida-completa",
    slug: "ritual-calma-compartida-experiencia-completa",
    // El catálogo usa el mismo nombre que el ritual anterior; se distingue como "experiencia completa".
    name: "Ritual calma compartida · Experiencia completa",
    shortName: "Calma compartida completa",
    category: "parejas",
    tagline: "Masaje, rostro y un brindis para dos.",
    description:
      "Masaje de aromaterapia en pareja, a elección entre pindas o lavanda y CBD, con hidratación facial exprés, mascarilla antioxidante y masaje craneal. Cierran con una copa de vino o una infusión gourmet y un snack ligero.",
    durationMin: 90,
    durationEstimated: true,
    price: 360_000,
    guests: 2,
    professionalsRequired: 2,
    skill: "masaje",
    minNoticeHours: 24,
    image: "/images/ritual-velas.jpg",
    imageAlt: "Ambiente de ritual con velas encendidas, rosas y toallas enrolladas",
    includes: [
      "Cabina privada para dos",
      "Masaje de aromaterapia de 60 min, a elección: pindas o lavanda y CBD",
      "Hidratación facial exprés con mascarilla antioxidante",
      "Masaje craneal",
      "Copa de vino o infusión gourmet y un snack ligero",
    ],
    benefits: ["Relajación de cuerpo, rostro y cabeza", "Tiempo de conexión sin ruido", "Ideal para aniversarios y celebraciones"],
    preparation: [
      ...COUPLE_PREPARATION,
      "Decidan qué masaje prefieren, pindas o lavanda y CBD: lo confirmamos al recibirlos.",
      "Avísennos de alergias o restricciones alimentarias.",
    ],
    aftercare: COUPLE_AFTERCARE,
    contraindications: [...new Set([...HERBAL_CONTRAINDICATIONS.slice(0, 3), ...CBD_CONTRAINDICATIONS.slice(0, 3)])],
    note: "Si eligen lavanda y CBD, tengan en cuenta que usa extracto botánico de aplicación externa. El vino es solo para mayores de 18 años.",
    badge: "Experiencia cumbre",
  },

  /* ---------------------------- Corporal ---------------------------- */
  {
    id: "silueta-definida",
    slug: "ritual-silueta-definida",
    name: "Ritual silueta definida",
    shortName: "Silueta definida",
    category: "corporal",
    tagline: "Contorno y firmeza en el abdomen.",
    description:
      "Terapia focalizada que combina cavitación y radiofrecuencia para movilizar la grasa localizada, mejorar la firmeza de la piel y ayudarte a estilizar el contorno abdominal.",
    durationMin: 60,
    durationEstimated: true,
    price: 130_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "corporal",
    image: "/images/corporal-silueta.jpg",
    imageAlt: "Abdomen definido de una mujer con ropa deportiva blanca",
    includes: ["Valoración del tejido y de tus antecedentes", "Cavitación en la zona", "Radiofrecuencia", "Recomendaciones de hidratación y hábitos"],
    benefits: ["Ayuda a movilizar la grasa localizada", "Mejora la firmeza de la piel", "Ayuda a estilizar el contorno abdominal"],
    preparation: BODY_PREPARATION,
    aftercare: BODY_AFTERCARE,
    contraindications: BODY_CONTRAINDICATIONS,
    note: BODY_NOTE,
  },
  {
    id: "piel-de-seda",
    slug: "ritual-piel-de-seda",
    name: "Ritual Piel de Seda",
    shortName: "Piel de Seda",
    category: "corporal",
    tagline: "Suavidad y firmeza para tu piel.",
    description:
      "Protocolo diseñado para mejorar la textura y apariencia de la piel de naranja. Combina aparatología moldeadora y drenaje linfático para estimular la circulación, disminuir la retención de líquidos y devolver firmeza.",
    durationMin: 60,
    durationEstimated: true,
    price: 145_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "corporal",
    image: "/images/corporal-silueta.jpg",
    imageAlt: "Piel firme y cuidada después de un tratamiento corporal",
    includes: ["Valoración del tejido y de tus antecedentes", "Aparatología moldeadora", "Drenaje linfático", "Recomendaciones de hidratación y hábitos"],
    benefits: ["Mejora la apariencia de la piel de naranja", "Ayuda a disminuir la retención de líquidos", "Estimula la circulación"],
    preparation: BODY_PREPARATION,
    aftercare: BODY_AFTERCARE,
    contraindications: BODY_CONTRAINDICATIONS,
    note: BODY_NOTE,
  },
  {
    id: "escultura-total",
    slug: "ritual-escultura-total",
    name: "Ritual Escultura Total",
    shortName: "Escultura Total",
    category: "corporal",
    tagline: "Dos horas dedicadas a tu figura.",
    description:
      "Sesión intensiva de 2 horas con aparatología personalizada según tu necesidad: cavitación, vacumterapia y radiofrecuencia. En casos de grasa localizada suele ayudar a reducir hasta aproximadamente 2 cm desde la primera sesión; el resultado varía en cada persona.",
    durationMin: 120,
    price: 210_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "corporal",
    image: "/images/corporal-silueta.jpg",
    imageAlt: "Contorno corporal definido",
    includes: [
      "Valoración del tejido y de tus antecedentes",
      "Plan de aparatología según tu necesidad",
      "Cavitación, vacumterapia y radiofrecuencia",
      "Recomendaciones de hidratación y hábitos",
    ],
    benefits: ["Trabaja grasa, líquido y flacidez en una sola visita", "Mejora la firmeza de la piel", "Ayuda a definir el contorno"],
    preparation: BODY_PREPARATION,
    aftercare: [...BODY_AFTERCARE, "La vacumterapia puede dejar marcas leves que desaparecen en pocos días."],
    contraindications: BODY_CONTRAINDICATIONS,
    note: BODY_NOTE,
    badge: "Intensivo",
  },
];

export function getService(id: string): Service | undefined {
  return SERVICES.find((s) => s.id === id);
}

export function getServiceBySlug(slug: string): Service | undefined {
  return SERVICES.find((s) => s.slug === slug);
}
