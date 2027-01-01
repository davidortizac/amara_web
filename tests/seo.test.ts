import { describe, expect, it } from "vitest";
import { SERVICES } from "@/content/services";
import { excerpt, faqJsonLd, serviceJsonLd, spaJsonLd } from "@/lib/seo";

describe("SEO", () => {
  it("los títulos de servicio son únicos y caben en Google", () => {
    const titles = SERVICES.map((s) => `${s.name}: ${s.searchName}`);
    expect(new Set(titles).size).toBe(titles.length);
    for (const s of SERVICES) expect(excerpt(s.description).length, s.id).toBeLessThanOrEqual(160);
  });

  it("los datos estructurados usan el precio del catálogo y no tienen vacíos", () => {
    for (const s of SERVICES) expect(serviceJsonLd(s)[0].offers?.price).toBe(s.price);
    expect(JSON.stringify([spaJsonLd(), faqJsonLd()])).not.toMatch(/undefined|null|por definir/);
    expect(spaJsonLd().openingHoursSpecification.opens).toMatch(/^\d\d:\d\d$/);
  });
});
