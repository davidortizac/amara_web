/**
 * Información del negocio. Todo lo que el propietario puede querer ajustar
 * (horarios, redes, pagos, políticas) vive aquí, y el asistente de IA lo lee
 * de este mismo archivo, así la web y el asistente nunca se contradicen.
 *
 * TODO(propietario): completar los campos marcados con "por definir".
 */

export const BUSINESS = {
  name: "AMARA",
  tagline: "conecta tu interior",
  description:
    "Spa de bienestar integral en Medellín: rituales faciales, aromaterapia, masajes relajantes, experiencias en pareja y moldeo corporal, en un espacio diseñado para que te sientas especial desde el primer momento.",
  city: "Medellín",
  region: "Antioquia",
  // TODO(propietario): barrio o sector, p. ej. "Laureles". Se muestra junto a la ciudad.
  area: "",
  // La dirección exacta no se publica, por decisión del propietario.
  address: "Medellín, Colombia. Te compartimos la ubicación exacta antes de tu cita",
  mapsUrl: "",
  phoneDisplay: "+57 3053422547",
  /** Solo dígitos, con indicativo de país. Se usa para enlaces de WhatsApp. */
  whatsapp: "573053422547",
  email: "contacto@amaraspa.com.co",
  /** Dominio público, sin barra final. */
  siteUrl: "https://amaraspa.com.co",
  currency: "COP",
  locale: "es-CO",
  timezone: "America/Bogota",
  /** Colombia no tiene horario de verano, por eso el desfase es fijo. */
  utcOffset: "-05:00",
} as const;

/** "Laureles, Medellín" o solo la ciudad si no hay barrio. */
export const PLACE = [BUSINESS.area, BUSINESS.city].filter(Boolean).join(", ");

/** URL base para metadatos, sitemap y robots. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV === "production" ? BUSINESS.siteUrl : "http://localhost:3000")
).replace(/\/$/, "");

export const SOCIAL = [
  { id: "instagram", label: "Instagram", handle: "@marcelaortizcosmetologa", url: "https://instagram.com/marcelaortizcosmetologa" },
  // TODO(propietario): agregar Facebook y TikTok (ids "facebook" y "tiktok") cuando existan las cuentas.
] as const;

/**
 * Reglas de agenda. La web solo ofrece horarios que cumplen todas estas reglas
 * y que además están libres en el calendario del propietario.
 */
export const SCHEDULE = {
  /** 1 = lunes ... 5 = viernes (ISO). */
  workingDays: [1, 2, 3, 4, 5],
  openTime: "11:00",
  /** Hora de inicio de la última sesión. La sesión puede terminar después. */
  lastStartTime: "17:00",
  /**
   * Hora máxima de cierre de una visita reservada en línea. Con ella, un paquete de
   * 4 horas inicia a más tardar a las 4:00 p. m.; más tarde se acuerda por WhatsApp.
   */
  latestEndTime: "20:00",
  slotStepMin: 30,
  /** Pausa entre citas para preparar la sala. */
  bufferMin: 30,
  /** Antelación mínima para reservar en línea. */
  minNoticeHours: 24,
  /** Hasta cuántos días en el futuro se puede reservar (un mes). */
  maxDaysAhead: 30,
  /** Duración máxima de una visita armada como paquete. */
  maxVisitMin: 240,
  /** Hasta cuántas horas antes se puede cancelar o reprogramar en línea. */
  changeDeadlineHours: 8,
  /** Se respetan los festivos de Colombia (Ley Emiliani). */
  closeOnHolidays: true,
  /** Fechas adicionales de cierre (YYYY-MM-DD). */
  extraClosedDates: [] as string[],
} as const;

/** Recordatorios de cita por WhatsApp (ver README → Recordatorios por WhatsApp). */
export const REMINDERS = {
  /** El del día anterior sale entre estas horas, también los domingos para las citas del lunes. */
  dayBeforeFrom: "10:00",
  dayBeforeUntil: "20:00",
  /** Si la persona acaba de reservar, se espera: ya tiene la confirmación en su correo. */
  afterBookingHours: 2,
  hoursBefore: 2,
  /** Con menos minutos que estos ya no se envía. */
  lastMinutes: 45,
  /** Nombres de las plantillas aprobadas en Meta. */
  templates: { "dia-antes": "recordatorio_dia_antes", "dos-horas": "recordatorio_dos_horas" },
} as const;

/**
 * Límites de consumo del asistente de IA. Al alcanzarlos, Alma no llama a la IA
 * y remite a WhatsApp. Una pregunta gasta entre 8.000 y 20.000 tokens, porque
 * cada llamada incluye el catálogo completo.
 */
export const CHAT_LIMITS = {
  /** Mensajes por visitante (IP) al día. El límite por minuto está en rate-limit.ts y wrangler.jsonc. */
  messagesPerVisitorDay: 40,
  /** Presupuesto total de tokens, entre todos los visitantes. */
  tokensPerDay: 2_000_000,
  tokensPerMonth: 20_000_000,
  /** Largo máximo de cada respuesta de la IA (incluye su razonamiento). */
  maxOutputTokens: 2048,
  /** Mensajes recientes de la conversación que se envían a la IA. */
  historyMessages: 12,
  /** Caracteres por mensaje. */
  maxChars: 800,
} as const;

export const HOURS_TEXT = "Lunes a viernes · 11:00 a. m. a 5:00 p. m. (inicio de la última sesión)";

/**
 * Descuentos por paquete (armados por el cliente en la web).
 * Por defecto no hay descuento: se cotiza a precio de lista.
 * Ejemplo para activar: [{ minServices: 2, percent: 5 }, { minServices: 3, percent: 10 }]
 */
export const PACKAGE_DISCOUNTS: { minServices: number; percent: number }[] = [];

export const PAYMENT = {
  methods: [
    {
      id: "en-sitio",
      label: "Pago en el spa",
      detail: "Efectivo, tarjeta débito o crédito el día de tu cita.",
    },
    {
      id: "transferencia",
      label: "Transferencia o billetera digital",
      detail: "Transferencia bancaria, Nequi o Daviplata. Te damos los datos en el spa, el día de tu cita.",
    },
  ],
  // TODO(propietario): si se exige abono para ciertos servicios, indicarlo aquí.
  depositText: "Tu reserva se confirma al instante, sin anticipo. Pagas el día de tu cita.",
  invoiceText: "Emitimos factura electrónica a nombre de la persona o empresa que indiques.",
} as const;

export const POLICIES = {
  cancellation:
    `Puedes cancelar o reprogramar sin costo hasta ${SCHEDULE.changeDeadlineHours} horas antes de tu cita desde “Mis reservas”.`,
  lateArrival:
    "Si llegas tarde haremos lo posible por atenderte completo; si la agenda no lo permite, la sesión terminará a la hora prevista.",
  minimumAge: "Los servicios están dirigidos a mayores de 18 años. Menores deben venir acompañados de un adulto responsable.",
  health:
    "Si tienes alguna condición médica, estás en embarazo o tomas medicamentos, cuéntanos al reservar para adaptar tu experiencia.",
} as const;

export const FAQS = [
  {
    q: "¿Dónde está AMARA?",
    a: `Estamos en ${PLACE}. Atendemos solo con cita y te compartimos la ubicación exacta antes de ella.`,
  },
  {
    q: "¿Cómo reservo mi cita?",
    a: "Desde la sección Reservar eliges uno o varios servicios, el día y la hora. La cita queda confirmada al instante y te llega la confirmación a tu correo. Los rituales en pareja se solicitan igual y te los confirmamos por correo.",
  },
  {
    q: "¿Puedo combinar varios servicios en una misma visita?",
    a: "Sí. Puedes armar tu propio paquete: los servicios se programan uno tras otro y la cotización se calcula automáticamente con los precios de lista. Si tu paquete dura 4 horas y quieres empezar después de las 4:00 p. m., escríbenos por WhatsApp para revisar la disponibilidad.",
  },
  {
    q: "¿Qué horarios manejan?",
    a: "Atendemos de lunes a viernes. La primera sesión inicia a las 11:00 a. m. y la última a las 5:00 p. m. No atendemos festivos.",
  },
  {
    q: "¿Cómo puedo pagar?",
    a: "En el spa con efectivo o tarjeta, o por transferencia, Nequi o Daviplata. Emitimos factura electrónica.",
  },
  {
    q: "¿Puedo cancelar o cambiar mi cita?",
    a: `Claro. Hasta ${SCHEDULE.changeDeadlineHours} horas antes, sin costo, desde Mis reservas con tu código y correo.`,
  },
  {
    q: "¿Tienen planes de varias sesiones?",
    a: "Sí. Hay planes faciales y de moldeo corporal con un valor preferencial. Elige el tuyo en Reservar y agenda la primera sesión; las siguientes se programan con el equipo en esa visita. Los de moldeo se pueden pagar en dos cuotas y tienen una vigencia de 3 meses.",
  },
  {
    q: "¿Con cuánta anticipación debo reservar?",
    a: `Con mínimo ${SCHEDULE.minNoticeHours} horas, y puedes agendar hasta con un mes de anticipación. Los rituales en pareja se solicitan en la misma página y te confirmamos por correo.`,
  },
  {
    q: "¿Los tratamientos con microagujas o aparatología tienen requisitos?",
    a: "Sí. Hacemos una valoración antes de empezar y hay casos en que no se recomiendan, como embarazo, marcapasos o infecciones activas en la zona. Cada servicio detalla los suyos.",
  },
] as const;

export function whatsappLink(text?: string) {
  const base = `https://wa.me/${BUSINESS.whatsapp}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/**
 * Datos del responsable del tratamiento de datos (Ley 1581 de 2012).
 * TODO(propietario): completar y hacer revisar las páginas /privacidad y /terminos por un asesor legal.
 */
export const LEGAL = {
  companyName: "Razón social por definir",
  taxId: "NIT por definir",
  lastUpdated: "31 de diciembre de 2026",
} as const;
