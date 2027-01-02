import { PACKAGE_DISCOUNTS } from "@/content/business";
import { planFirstService, type Plan } from "@/content/plans";
import { getService, type Service } from "@/content/services";

export type QuoteLine = {
  serviceId: string;
  name: string;
  durationMin: number;
  price: number;
  guests: number;
};

export type Quote = {
  lines: QuoteLine[];
  subtotal: number;
  discountPercent: number;
  discount: number;
  total: number;
  durationMin: number;
  isPackage: boolean;
};

const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatCOP(value: number): string {
  return cop.format(value);
}

/** Resuelve ids únicos y válidos manteniendo el orden elegido por el cliente. */
export function resolveServices(ids: string[]): Service[] {
  const seen = new Set<string>();
  const out: Service[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    const s = getService(id);
    if (s) {
      seen.add(id);
      out.push(s);
    }
  }
  return out;
}

export function packageDiscountPercent(count: number): number {
  return PACKAGE_DISCOUNTS.filter((d) => count >= d.minServices).reduce(
    (max, d) => Math.max(max, d.percent),
    0,
  );
}

/** Cotización basada en los precios de lista de cada servicio. */
export function quote(serviceIds: string[]): Quote {
  const services = resolveServices(serviceIds);
  const lines = services.map((s) => ({
    serviceId: s.id,
    name: s.name,
    durationMin: s.durationMin,
    price: s.price,
    guests: s.guests,
  }));
  const subtotal = lines.reduce((sum, l) => sum + l.price, 0);
  const discountPercent = packageDiscountPercent(lines.length);
  // Se redondea a la centena para que el total sea un valor "limpio" en pesos.
  const discount = Math.round((subtotal * discountPercent) / 100 / 100) * 100;
  return {
    lines,
    subtotal,
    discountPercent,
    discount,
    total: subtotal - discount,
    durationMin: lines.reduce((sum, l) => sum + l.durationMin, 0),
    isPackage: lines.length > 1,
  };
}

/** Un plan tiene precio fijo; en la visita se realiza su primera sesión. */
export function planQuote(plan: Plan): Quote {
  const first = getService(planFirstService(plan))!;
  return {
    lines: [{ serviceId: first.id, name: plan.name, durationMin: first.durationMin, price: plan.price, guests: first.guests }],
    subtotal: plan.price,
    discountPercent: 0,
    discount: 0,
    total: plan.price,
    durationMin: first.durationMin,
    isPackage: false,
  };
}
