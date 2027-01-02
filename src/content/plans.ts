import { getService, type ServiceCategory } from "./services";

/**
 * Planes de varias sesiones (páginas "Facial" y "Moldeo" del catálogo).
 *
 * No son lo mismo que combinar servicios en una visita: en la web se reserva la
 * primera sesión del plan y las siguientes se programan con el equipo en el spa.
 */
export type Plan = {
  id: string;
  name: string;
  category: Extract<ServiceCategory, "facial" | "corporal">;
  description: string;
  sessions: { serviceId: string; count: number }[];
  /** Precio total del plan en COP. */
  price: number;
};

const CONTINUITY = "Continuidad, mejores resultados y un valor preferencial.";

export const PLANS: Plan[] = [
  {
    id: "duo-luminoso",
    name: "Dúo Luminoso",
    category: "facial",
    description: "Ideal para mantener la piel limpia e hidratada durante dos meses, sin procedimientos invasivos.",
    sessions: [
      { serviceId: "purificacion-profunda", count: 1 },
      { serviceId: "ritual-luminoso", count: 1 },
    ],
    price: 230_000,
  },
  {
    id: "renovacion-total",
    name: "Renovación Total",
    category: "facial",
    description: "Para quienes quieren un cambio completo y cuidado constante durante 3 meses, sin sobreestimular la piel.",
    sessions: [
      { serviceId: "ritual-porcelana", count: 2 },
      { serviceId: "ritual-luminoso", count: 1 },
    ],
    price: 515_000,
  },
  {
    id: "piel-coreana",
    name: "Piel Coreana",
    category: "facial",
    description: "Plan estándar para mejorar textura, marcas y uniformidad, aprovechando el ciclo de renovación celular.",
    sessions: [{ serviceId: "ritual-porcelana", count: 3 }],
    price: 640_000,
  },
  { id: "silueta-5", name: "Silueta definida · 5 sesiones", category: "corporal", description: CONTINUITY, sessions: [{ serviceId: "silueta-definida", count: 5 }], price: 575_000 },
  { id: "silueta-10", name: "Silueta definida · 10 sesiones", category: "corporal", description: CONTINUITY, sessions: [{ serviceId: "silueta-definida", count: 10 }], price: 990_000 },
  { id: "seda-5", name: "Piel de Seda · 5 sesiones", category: "corporal", description: CONTINUITY, sessions: [{ serviceId: "piel-de-seda", count: 5 }], price: 650_000 },
  { id: "seda-10", name: "Piel de Seda · 10 sesiones", category: "corporal", description: CONTINUITY, sessions: [{ serviceId: "piel-de-seda", count: 10 }], price: 1_150_000 },
  { id: "escultura-5", name: "Escultura Total · 5 sesiones", category: "corporal", description: CONTINUITY, sessions: [{ serviceId: "escultura-total", count: 5 }], price: 925_000 },
  { id: "escultura-8", name: "Escultura Total · Plan transformación", category: "corporal", description: "Ocho sesiones intensivas para acompañar tu proceso paso a paso.", sessions: [{ serviceId: "escultura-total", count: 8 }], price: 1_360_000 },
];

export const PLAN_LABELS: Record<Plan["category"], string> = { facial: "Planes faciales", corporal: "Moldeo corporal" };

/**
 * Condiciones por tipo de plan. El catálogo solo define cuotas y vigencia para
 * los de moldeo. TODO(propietario): confirmar las de los planes faciales.
 */
export const PLAN_TERMS: Record<Plan["category"], string> = {
  facial: "En tu primera sesión acordamos la forma de pago y la vigencia.",
  corporal: "Puedes pagar en dos cuotas (50 % al iniciar y 50 % en la tercera sesión). Vigencia de 3 meses.",
};

export const PLAN_HOW_TO = "Reservas en línea la primera sesión y, ese día, programamos contigo las siguientes.";

export function getPlan(id: unknown): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}

/** Servicio con el que empieza el plan: es la sesión que se reserva en la web. */
export function planFirstService(plan: Plan): string {
  return plan.sessions[0].serviceId;
}

export function planSessions(plan: Plan): number {
  return plan.sessions.reduce((sum, s) => sum + s.count, 0);
}

/** Lo que costarían las mismas sesiones a precio de lista. */
export function planListPrice(plan: Plan): number {
  return plan.sessions.reduce((sum, s) => sum + getService(s.serviceId)!.price * s.count, 0);
}

export function planSavings(plan: Plan): number {
  return planListPrice(plan) - plan.price;
}

export function planContents(plan: Plan): string {
  return plan.sessions
    .map((s) => `${s.count} ${s.count === 1 ? "sesión" : "sesiones"} de ${getService(s.serviceId)!.name}`)
    .join(" + ");
}

export function plansFor(serviceId: string): Plan[] {
  return PLANS.filter((p) => p.sessions.some((s) => s.serviceId === serviceId));
}
