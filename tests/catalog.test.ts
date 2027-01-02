import { existsSync, globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUSINESS } from "@/content/business";
import { BODY_GUIDES, CARE_GUIDES, careGuideFor } from "@/content/care";
import { PLANS, planSavings } from "@/content/plans";
import { BOOKABLE_TEAM, instantBooking, PROFESSIONALS, professionalsFor } from "@/content/professionals";
import { CATEGORY_ORDER, getService, SERVICES } from "@/content/services";

describe("catálogo", () => {
  it("tiene ids y slugs únicos, imágenes existentes y equipo suficiente", () => {
    expect(new Set(SERVICES.map((s) => s.id)).size).toBe(SERVICES.length);
    expect(new Set(SERVICES.map((s) => s.slug)).size).toBe(SERVICES.length);
    for (const s of SERVICES) {
      expect(existsSync(`public${s.image}`), s.image).toBe(true);
      expect(professionalsFor(s.skill).length, s.id).toBeGreaterThan(0);
      if (s.professionalsRequired === 1) expect(instantBooking(s), s.id).toBe(true);
    }
  });

  it("no deja secciones vacías y respeta los precios por pareja", () => {
    for (const c of CATEGORY_ORDER) expect(SERVICES.some((s) => s.category === c), c).toBe(true);
    expect(getService("masaje-aceites")).toBeUndefined();
    expect(getService("hechizo-herbal")!.price).toBe(235_000);
    expect(getService("calma-compartida")!.price).toBe(290_000);
  });

  it("todos los rituales faciales tienen guía de cuidado con foto", () => {
    expect(CARE_GUIDES.map((g) => g.service.id)).toEqual(SERVICES.filter((s) => s.category === "facial").map((s) => s.id));
    for (const g of CARE_GUIDES) expect(existsSync(`public${g.image}`), g.image).toBe(true);
  });

  it("todos los servicios enlazan a una guía de cuidado que existe", () => {
    for (const s of SERVICES) {
      expect(careGuideFor(s)?.href, s.id).toMatch(s.category === "facial" ? /^\/cuidados#/ : /^\/cuidados\/corporal#/);
      expect(s.expect?.length, s.id).toBeGreaterThan(0);
    }
    for (const g of BODY_GUIDES) {
      expect(existsSync(`public${g.image}`), g.image).toBe(true);
      expect(g.services.length, g.id).toBeGreaterThan(0);
    }
    expect(getService("silueta-definida")!.expect!.join(" ")).not.toMatch(/morados/);
  });

  it("los ahorros de los planes de moldeo coinciden con los impresos en el catálogo", () => {
    const savings = Object.fromEntries(PLANS.filter((p) => p.category === "corporal").map((p) => [p.id, planSavings(p)]));
    expect(savings).toEqual({
      "silueta-5": 75_000,
      "silueta-10": 310_000,
      "seda-5": 75_000,
      "seda-10": 300_000,
      "escultura-5": 125_000,
      "escultura-8": 320_000,
    });
  });

  it("todos los planes son más económicos que las sesiones sueltas", () => {
    for (const p of PLANS) expect(planSavings(p), p.id).toBeGreaterThan(0);
  });

  it("el enlace de WhatsApp usa el mismo número que se muestra", () => {
    expect(BUSINESS.phoneDisplay.replace(/\D/g, "")).toBe(BUSINESS.whatsapp);
  });
});

describe("WhatsApp solo en casos excepcionales", () => {
  it("ninguna página nueva enlaza a WhatsApp para reservar, cotizar o preguntar", () => {
    const linked = globSync("src/**/*.tsx").filter((f) => /whatsappLink|wa\.me/.test(readFileSync(f, "utf8"))).map((f) => f.split("/").pop()).sort();
    // Chat o verificación caídos, paquete después de las 4 p. m., cambio tardío y el panel interno.
    expect(linked).toEqual(["BookingWizard.tsx", "ChatWidget.tsx", "DateTimePicker.tsx", "ManageBooking.tsx", "SpaPanel.tsx"]);
  });
});

describe("equipo", () => {
  it("quien no tiene servicios asignados se muestra, pero no recibe reservas", () => {
    const visibles = PROFESSIONALS.filter((p) => p.skills.length === 0).map((p) => p.id);
    expect(visibles).toEqual(["isabel-ramirez", "yessica-gutierrez"]);
    expect(BOOKABLE_TEAM.map((p) => p.id)).toEqual(["lina-ortiz"]);
  });
});
