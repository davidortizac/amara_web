/**
 * Catálogo de servicios AMARA (edición diciembre de 2026).
 * Nombres, precios y descripciones: catálogo oficial (imágenes en docs/).
 * Preparación, cuidados y qué esperar: guías de cuidado facial y corporal de AMARA.
 * Las contraindicaciones son una redacción propuesta, pendiente de validar por el
 * equipo (ver docs/procesos.md).
 * Para agregar un servicio basta con añadir un objeto a `SERVICES` y ejecutar
 * `npm run docs:procesos`. Los planes de varias sesiones están en plans.ts.
 */

export type ServiceCategory = "facial" | "aromaterapia" | "parejas" | "corporal";

export type Service = {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  /** Cómo lo busca la gente en Google; completa el título de la página (SEO). */
  searchName: string;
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
  /** Periodo que cubren los cuidados posteriores, p. ej. "primera semana". */
  aftercareWindow?: string;
  aftercare: string[];
  /** Qué es normal sentir los días siguientes. Solo servicios con guía de cuidado (ver care.ts). */
  expect?: string[];
  contraindications: string[];
  /** Nota destacada (p. ej. requisitos de valoración). */
  note?: string;
  badge?: string;
};

export type Skill = "masaje" | "facial" | "corporal";

/** Orden y nombres de las secciones, como en el catálogo. */
export const CATEGORY_ORDER: ServiceCategory[] = ["facial", "aromaterapia", "parejas", "corporal"];

export const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  facial: "Facial",
  aromaterapia: "Aromaterapia",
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

/* Cuidados de masajes y aromaterapia: "Guía de cuidado corporal" de AMARA (ver care.ts). */
export const MASSAGE_CARE = {
  preparation: [
    "Evita comidas muy pesadas o alcohol al menos 1 a 2 horas antes.",
    "Ven con ropa cómoda y, si puedes, toma un baño tibio antes.",
    "Cuéntanos si tienes alergia a alguna hierba o aceite esencial (como la lavanda), embarazo, fiebre o lesiones recientes.",
  ],
  aftercare: [
    "Toma 1 o 2 vasos de agua o una infusión tibia al terminar.",
    "Evita el aire frío directo y los cambios bruscos de temperatura, sobre todo después del calor de las pindas.",
    "Si puedes, descansa un rato y deja el ejercicio intenso para otro día.",
  ],
  expect: [
    "Sensación inmediata de ligereza y calma, y un sueño más profundo esa noche.",
    "Con maniobras descontracturantes más firmes puede aparecer una molestia muscular leve, parecida a la de después de entrenar. Dura de 24 a 48 horas y cede con hidratación y calor suave.",
  ],
};

const COUPLE_PREPARATION = [
  "Reserven con al menos 24 horas de antelación, para coordinar la agenda.",
  "Lleguen 10 minutos antes para instalarse juntos.",
  "Eviten comidas muy pesadas o alcohol al menos 1 a 2 horas antes.",
  "Vengan con ropa cómoda y, si pueden, tomen un baño tibio antes.",
  "Infórmennos alergias a hierbas o aceites esenciales, embarazo, fiebre o lesiones recientes de cualquiera de los dos.",
];
const COUPLE_AFTERCARE = [
  "Tomen 1 o 2 vasos de agua o una infusión tibia al terminar.",
  "Eviten el aire frío directo y los cambios bruscos de temperatura.",
  "Si pueden, descansen un rato y dejen el ejercicio intenso para otro día.",
];

/* Cuidados de reducción y moldeo: "Guía de cuidado corporal" de AMARA (ver care.ts). */
const VACUUM_EXPECT =
  "Sensibilidad leve o pequeños morados: pueden aparecer tras la vacumterapia en zonas con celulitis o piel muy sensible. Suelen reabsorberse en 3 a 7 días.";
export const BODY_CARE = {
  preparation: [
    "Hidratación clave: bebe entre 1,5 y 2 litros de agua el día anterior y en las horas previas a la sesión.",
    "Alimentación: evita comidas copiosas, fritos, azúcares refinados y alcohol 24 horas antes.",
    "Avísanos si tienes: embarazo o lactancia, marcapasos o implantes metálicos, alteraciones del hígado o los riñones, colesterol o triglicéridos muy altos sin control, o problemas de coagulación.",
  ],
  aftercareWindow: "primera semana",
  aftercare: [
    "Hidratación: mantén unos 2 litros de agua al día durante los 3 días siguientes.",
    "Alimentación: evita por 48 a 72 horas el alcohol, las comidas altas en grasa y los azúcares simples.",
    "Actividad física suave: haz una caminata rápida de 20 a 30 minutos el mismo día o al día siguiente.",
    "Calor y sol: evita sauna, turco, agua muy caliente o sol directo en la zona tratada durante las primeras 24 a 48 horas, sobre todo tras la radiofrecuencia.",
  ],
  expect: [
    "Enrojecimiento y calor local: muy comunes con la radiofrecuencia y la vacumterapia. Suelen desaparecer en pocas horas.",
    VACUUM_EXPECT,
    "Ganas frecuentes de orinar: es normal durante las primeras 24 a 48 horas tras el drenaje y la cavitación.",
    "Zumbido suave en los oídos: puede percibirse solo durante la cavitación, por el ultrasonido, y desaparece al terminar la sesión.",
  ],
};
const BODY_CONTRAINDICATIONS = [
  "Embarazo o lactancia",
  "Marcapasos u otros implantes electrónicos o metálicos",
  "Enfermedad hepática, renal o cardíaca",
  "Trombosis, várices severas, problemas de coagulación o uso de anticoagulantes",
  "Colesterol o triglicéridos muy altos sin control",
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
    searchName: "limpieza facial hidratante",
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
    preparation: [
      "Ven preferiblemente con el rostro limpio o con maquillaje ligero.",
      "Cuéntanos si tienes alguna irritación activa o alergia a algún ingrediente cosmético.",
    ],
    aftercare: [
      "Evita tocar el rostro innecesariamente durante las primeras horas.",
      "Mantén la hidratación y usa protector solar (SPF 30–50+) a diario.",
      "Dale un respiro a tu piel por 24 horas: solo hidratación suave, agua tibia y protector solar.",
      "Puedes retomar tu rutina habitual y el maquillaje al día siguiente.",
    ],
    expect: [
      "Piel más fresca, suave e hidratada desde el primer día.",
      "Si tu piel es reactiva, puede haber una leve sensibilidad o un enrojecimiento muy pasajero, que desaparece en pocas horas.",
    ],
    contraindications: FACIAL_CONTRAINDICATIONS,
  },
  {
    id: "purificacion-profunda",
    slug: "ritual-purificacion-profunda",
    name: "Ritual purificación profunda",
    shortName: "Purificación profunda",
    searchName: "limpieza facial profunda",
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
    preparation: [
      "Suspende exfoliantes granulados, ácidos (glicólico, salicílico) o retinoides 48 a 72 horas antes.",
      "No te depiles con cera ni expongas la zona a sol intenso los días previos.",
      "Avísanos si tienes un brote activo de herpes labial: recomendamos reprogramar hasta que sane.",
    ],
    aftercareWindow: "primeras 48 a 72 horas",
    aftercare: [
      "No uses maquillaje pesado ni toques los puntos de extracción durante las primeras 24 horas.",
      "Evita sauna, turco, jacuzzi, piscina, sol directo y ejercicio intenso con sudoración excesiva durante las primeras 24 a 48 horas.",
      "Usa únicamente limpiador suave (agua tibia, secar a toques), crema hidratante calmante y protector solar SPF 50+ reaplicado cada 3 a 4 horas.",
      "Pausa ácidos y retinoides durante 3 a 5 días.",
    ],
    expect: [
      "Enrojecimiento leve en las zonas de extracción durante 24 a 48 horas, con ligera sensibilidad al tacto o sequedad superficial.",
      "Posibles pequeñas costras puntiformes que caen solas: no las arranques.",
      "A partir del día 2 o 3, la piel suele verse mucho más limpia y luminosa.",
    ],
    contraindications: FACIAL_CONTRAINDICATIONS,
    badge: "Esencial",
  },
  {
    id: "ritual-porcelana",
    slug: "ritual-porcelana",
    name: "Ritual Porcelana",
    shortName: "Ritual Porcelana",
    searchName: "facial para la textura de la piel",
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
      "Suspende retinoides, ácidos exfoliantes, peróxido de benzoilo y productos despigmentantes 3 días antes.",
      "Evita el sol directo, las camas de bronceado y los autobronceadores 3 días antes. No se puede realizar si hay quemadura solar o herpes activo.",
      "Evita peelings químicos o depilación facial con cera 2 semanas antes.",
      "Si sueles tener herpes labial o tomas anticoagulantes, avísanos antes de reservar.",
    ],
    aftercareWindow: "primera semana",
    aftercare: [
      "Primeras 24 horas: no apliques maquillaje ni laves el rostro hasta la indicación dada en cabina. Duerme con una funda de almohada limpia.",
      "Días 1 a 4: usa únicamente limpiador suave sin fragancia, crema reparadora o calmante (por ejemplo, pantenol, centella o ceramidas) y agua tibia. Seca a toques, sin frotar.",
      "Protección solar estricta: evita el sol directo al menos 14 días. Usa protector mineral o de amplio espectro SPF 30–50+ desde el día siguiente y reaplícalo cada 2 horas al aire libre.",
      "Pausa por 7 días: retinol, vitamina C, ácidos exfoliantes, cepillos limpiadores, tónicos con alcohol, ejercicio intenso, sauna, turco y piscina.",
    ],
    expect: [
      "Días 0 a 2: enrojecimiento similar a una quemadura solar leve, sensación de calor, tirantez y ligera hinchazón que disminuyen progresivamente.",
      "Días 3 a 7: sequedad, ligera aspereza o descamación fina. No hales ni exfolies los pellejitos.",
      "Semanas 2 a 4: la piel luce más uniforme, suave y luminosa a medida que avanza la renovación celular y la síntesis de colágeno.",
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
    searchName: "masaje con pindas calientes",
    category: "aromaterapia",
    tagline: "El calor de las hierbas que abraza.",
    description:
      "Masaje con pindas: saquitos de tela calientes rellenos de hierbas aromáticas, flores y especias. El calor suave y los aceites que liberan relajan los músculos tensos, estimulan la circulación y brindan una sensación envolvente de paz y calidez.",
    durationMin: 60,
    price: 160_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "masaje",
    image: "/images/aromaterapia-hierbas.jpg",
    imageAlt: "Saquito de tela con hierbas aromáticas y flores secas",
    includes: [
      "Conversación breve sobre tensiones, alergias y sensibilidad al calor",
      "Prueba de temperatura de las pindas",
      "Masaje con pindas de hierbas, flores y especias",
      "Cierre de relajación",
    ],
    benefits: ["Relaja los músculos tensos", "Estimula la circulación", "Sensación envolvente de paz y calidez"],
    preparation: [
      "Llega 10 minutos antes para instalarte con calma.",
      ...MASSAGE_CARE.preparation,
    ],
    aftercare: MASSAGE_CARE.aftercare,
    expect: MASSAGE_CARE.expect,
    contraindications: HERBAL_CONTRAINDICATIONS,
  },
  {
    id: "pura-calma",
    slug: "ritual-pura-calma",
    name: "Ritual pura calma",
    shortName: "Pura calma",
    searchName: "masaje relajante con lavanda y CBD",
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
      ...MASSAGE_CARE.preparation,
      "Cuéntanos también qué medicamentos tomas.",
    ],
    aftercare: MASSAGE_CARE.aftercare,
    expect: MASSAGE_CARE.expect,
    contraindications: CBD_CONTRAINDICATIONS,
    note: CBD_NOTE,
  },

  /* ---------------------------- Parejas ---------------------------- */
  {
    id: "hechizo-herbal",
    slug: "ritual-hechizo-herbal-pareja",
    name: "Ritual hechizo herbal en pareja",
    shortName: "Hechizo herbal",
    searchName: "masaje en pareja con pindas",
    category: "parejas",
    tagline: "Pindas calientes para soltar juntos.",
    description:
      "Masaje para dos con pindas: saquitos de tela calientes rellenos de hierbas aromáticas, flores y especias. El calor suave y los aceites que liberan relajan los músculos tensos y brindan una sensación envolvente de paz y calidez.",
    durationMin: 60,
    durationEstimated: true,
    price: 235_000,
    guests: 2,
    professionalsRequired: 2,
    skill: "masaje",
    image: "/images/pareja-masaje-pindas.jpg",
    imageAlt: "Manos de una terapeuta aplican dos pindas de hierbas calientes durante un masaje",
    includes: [
      "Cabina privada para dos",
      "Prueba de temperatura de las pindas",
      "Masaje para dos con pindas",
      "Cierre de relajación",
    ],
    benefits: ["Suelten tensiones al mismo tiempo", "Relaja los músculos y estimula la circulación", "Tiempo de conexión sin ruido"],
    preparation: COUPLE_PREPARATION,
    aftercare: COUPLE_AFTERCARE,
    expect: MASSAGE_CARE.expect,
    contraindications: HERBAL_CONTRAINDICATIONS,
  },
  {
    id: "calma-compartida",
    slug: "ritual-calma-compartida-pareja",
    name: "Ritual calma compartida en pareja",
    shortName: "Calma compartida",
    searchName: "masaje en pareja con lavanda y CBD",
    category: "parejas",
    tagline: "Lavanda y CBD, a dos ritmos.",
    description:
      "Una experiencia de relajación superior para dos que combina maniobras suaves y descontracturantes con aceite esencial de lavanda y extracto botánico de CBD. Ideal cuando ambos acumulan estrés o fatiga muscular y quieren descansar mejor.",
    durationMin: 60,
    durationEstimated: true,
    price: 290_000,
    guests: 2,
    professionalsRequired: 2,
    skill: "masaje",
    image: "/images/masaje-pareja.jpg",
    imageAlt: "Pareja recibiendo un masaje relajante a la luz de las velas",
    includes: [
      "Cabina privada para dos",
      "Masaje para dos",
      "Aceite esencial de lavanda y extracto botánico de CBD",
      "Cierre de relajación",
    ],
    benefits: ["Ayuda a liberar el estrés de ambos", "Alivia la sensación de fatiga muscular", "Favorece el descanso"],
    preparation: COUPLE_PREPARATION,
    aftercare: COUPLE_AFTERCARE,
    expect: MASSAGE_CARE.expect,
    contraindications: CBD_CONTRAINDICATIONS,
    note: CBD_NOTE,
  },
  {
    id: "calma-compartida-completa",
    slug: "ritual-calma-compartida-experiencia-completa",
    // El catálogo usa el mismo nombre que el ritual anterior; se distingue como "experiencia completa".
    name: "Ritual calma compartida · Experiencia completa",
    shortName: "Calma compartida completa",
    searchName: "masaje y facial en pareja",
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
    expect: MASSAGE_CARE.expect,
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
    searchName: "cavitación y radiofrecuencia",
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
    image: "/images/corporal-equipo.jpg",
    imageAlt: "Tratamiento con equipo de radiofrecuencia sobre el abdomen",
    includes: ["Valoración del tejido y de tus antecedentes", "Cavitación en la zona", "Radiofrecuencia", "Recomendaciones de hidratación y hábitos"],
    benefits: ["Ayuda a movilizar la grasa localizada", "Mejora la firmeza de la piel", "Ayuda a estilizar el contorno abdominal"],
    preparation: BODY_CARE.preparation,
    aftercareWindow: BODY_CARE.aftercareWindow,
    aftercare: BODY_CARE.aftercare,
    // Este ritual no incluye vacumterapia.
    expect: BODY_CARE.expect.filter((e) => e !== VACUUM_EXPECT),
    contraindications: BODY_CONTRAINDICATIONS,
    note: BODY_NOTE,
  },
  {
    id: "piel-de-seda",
    slug: "ritual-piel-de-seda",
    name: "Ritual Piel de Seda",
    shortName: "Piel de Seda",
    searchName: "tratamiento para piel de naranja",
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
    image: "/images/corporal-seda.jpg",
    imageAlt: "Masaje manual de drenaje sobre toallas blancas",
    includes: ["Valoración del tejido y de tus antecedentes", "Aparatología moldeadora", "Drenaje linfático", "Recomendaciones de hidratación y hábitos"],
    benefits: ["Mejora la apariencia de la piel de naranja", "Ayuda a disminuir la retención de líquidos", "Estimula la circulación"],
    preparation: BODY_CARE.preparation,
    aftercareWindow: BODY_CARE.aftercareWindow,
    aftercare: BODY_CARE.aftercare,
    expect: BODY_CARE.expect,
    contraindications: BODY_CONTRAINDICATIONS,
    note: BODY_NOTE,
  },
  {
    id: "escultura-total",
    slug: "ritual-escultura-total",
    name: "Ritual Escultura Total",
    shortName: "Escultura Total",
    searchName: "moldeo corporal",
    category: "corporal",
    tagline: "Dos horas dedicadas a tu figura.",
    description:
      "Sesión intensiva de 2 horas con aparatología personalizada según tu necesidad: cavitación, vacumterapia y radiofrecuencia. En casos de grasa localizada suele ayudar a reducir hasta aproximadamente 2 cm desde la primera sesión; el resultado varía en cada persona.",
    durationMin: 120,
    price: 210_000,
    guests: 1,
    professionalsRequired: 1,
    skill: "corporal",
    image: "/images/corporal-escultura.jpg",
    imageAlt: "Mujer de perfil envuelta en una toalla blanca",
    includes: [
      "Valoración del tejido y de tus antecedentes",
      "Plan de aparatología según tu necesidad",
      "Cavitación, vacumterapia y radiofrecuencia",
      "Recomendaciones de hidratación y hábitos",
    ],
    benefits: ["Trabaja grasa, líquido y flacidez en una sola visita", "Mejora la firmeza de la piel", "Ayuda a definir el contorno"],
    preparation: BODY_CARE.preparation,
    aftercareWindow: BODY_CARE.aftercareWindow,
    aftercare: BODY_CARE.aftercare,
    expect: BODY_CARE.expect,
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
