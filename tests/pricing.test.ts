import { describe, expect, it } from "vitest";
import { formatCOP, quote } from "@/lib/pricing";

describe("cotización", () => {
  it("suma precios y duraciones de lista", () => {
    const q = quote(["masaje-aceites", "purificacion-profunda"]);
    expect(q.subtotal).toBe(340_000);
    expect(q.total).toBe(340_000);
    expect(q.durationMin).toBe(180);
    expect(q.isPackage).toBe(true);
  });

  it("ignora ids repetidos o desconocidos", () => {
    const q = quote(["ritual-porcelana", "ritual-porcelana", "no-existe"]);
    expect(q.lines).toHaveLength(1);
    expect(q.total).toBe(250_000);
  });

  it("formatea en pesos colombianos", () => {
    expect(formatCOP(420_000).replace(/\s/g, " ")).toMatch(/\$ ?420\.000/);
  });
});
