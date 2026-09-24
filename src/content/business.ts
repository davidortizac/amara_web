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
    "Spa de bienestar integral: masajes con aceites esenciales, rituales en pareja, limpieza facial y sueroterapia biorreguladora, en un espacio diseñado para que te sientas especial desde el primer momento.",
  city: "Colombia",
  address: "Dirección por definir",
  mapsUrl: "",
  phoneDisplay: "+57 3053422547",
  /** Solo dígitos, con indicativo de país. Se usa para enlaces de WhatsApp. */
  whatsapp: "573053422747",
  email: "reservas@amaraspa.co",
  currency: "COP",
  locale: "es-CO",
  timezone: "America/Bogota",
  /** Colombia no tiene horario de verano, por eso el desfase es fijo. */
  utcOffset: "-05:00",
} as const;

export const SOCIAL = [
  { id: "instagram", label: "Instagram", handle: "@amara.spa", url: "https://instagram.com/" },
  { id: "facebook", label: "Facebook", handle: "AMARA Spa", url: "https://facebook.com/" },
  { id: "tiktok", label: "TikTok", handle: "@amara.spa", url: "https://tiktok.com/" },
] as const;

/**
 * Reglas de agenda. La web solo ofrece horarios que cumplen todas estas reglas
 * y que además están libres en el calendario del propietario.
 */
export const SCHEDULE = {
  /** 1 = lunes ... 5 = viernes (ISO). */
  workingDays: [1, 2, 3, 4, 5],
  openTime: "08:00",
  /** Hora de inicio de la última sesión. La sesión puede terminar después. */
  lastStartTime: "17:00",
  slotStepMin: 30,
  /** Pausa entre citas para preparar la sala. */
  bufferMin: 15,
  /** Antelación mínima para reservar en línea. */
  minNoticeHours: 3,
  /** Hasta cuántos días en el futuro se puede reservar. */
  maxDaysAhead: 60,
  /** Duración máxima de una visita armada como paquete. */
  maxVisitMin: 240,
  /** Hasta cuántas horas antes se puede cancelar o reprogramar en línea. */
  changeDeadlineHours: 24,
  /** Se respetan los festivos de Colombia (Ley Emiliani). */
  closeOnHolidays: true,
  /** Fechas adicionales de cierre (YYYY-MM-DD). */
  extraClosedDates: [] as string[],
} as const;

export const HOURS_TEXT = "Lunes a viernes · 8:00 a. m. a 5:00 p. m. (inicio de la última sesión)";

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
      detail: "Transferencia bancaria, Nequi o Daviplata. Te enviamos los datos por WhatsApp al confirmar.",
    },
  ],
  // TODO(propietario): si se exige abono para ciertos servicios, indicarlo aquí.
  depositText: "Tu reserva se confirma al instante, sin anticipo. Pagas el día de tu cita.",
  invoiceText: "Emitimos factura electrónica a nombre de la persona o empresa que indiques.",
} as const;

export const POLICIES = {
  cancellation:
    "Puedes cancelar o reprogramar sin costo hasta 24 horas antes de tu cita desde “Mis reservas” o escribiéndonos por WhatsApp.",
  lateArrival:
    "Si llegas tarde haremos lo posible por atenderte completo; si la agenda no lo permite, la sesión terminará a la hora prevista.",
  minimumAge: "Los servicios están dirigidos a mayores de 18 años. Menores deben venir acompañados de un adulto responsable.",
  health:
    "Si tienes alguna condición médica, estás en embarazo o tomas medicamentos, cuéntanos al reservar para adaptar tu experiencia.",
} as const;

export const FAQS = [
  {
    q: "¿Cómo reservo mi cita?",
    a: "Desde la sección Reservar eliges uno o varios servicios, tu profesional (o te asignamos el ideal), el día y la hora. La cita queda confirmada al instante y te llega la invitación a tu correo.",
  },
  {
    q: "¿Puedo combinar varios servicios en una misma visita?",
    a: "Sí. Puedes armar tu propio paquete: los servicios se programan uno tras otro y la cotización se calcula automáticamente con los precios de lista.",
  },
  {
    q: "¿Qué horarios manejan?",
    a: "Atendemos de lunes a viernes. La primera sesión inicia a las 8:00 a. m. y la última a las 5:00 p. m. No atendemos festivos.",
  },
  {
    q: "¿Cómo puedo pagar?",
    a: "En el spa con efectivo o tarjeta, o por transferencia, Nequi o Daviplata. Emitimos factura electrónica.",
  },
  {
    q: "¿Puedo cancelar o cambiar mi cita?",
    a: "Claro. Hasta 24 horas antes, sin costo, desde Mis reservas con tu código y correo, o escribiéndonos por WhatsApp.",
  },
  {
    q: "¿La sueroterapia requiere algún requisito?",
    a: "Sí. Realizamos una valoración previa y firmas un consentimiento informado. Ven con algo ligero en el estómago y trae la lista de medicamentos que tomas.",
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
  privacyEmail: BUSINESS.email,
  lastUpdated: "23 de septiembre de 2026",
} as const;
