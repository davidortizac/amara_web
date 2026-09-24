import { describe, expect, it } from "vitest";
import { colombianHolidays } from "@/lib/holidays";

describe("festivos de Colombia", () => {
  it("calcula los 18 festivos de 2026", () => {
    expect([...colombianHolidays(2026)].sort()).toEqual([
      "2026-01-01", "2026-01-12", "2026-03-23", "2026-04-02", "2026-04-03", "2026-05-01",
      "2026-05-18", "2026-06-08", "2026-06-15", "2026-06-29", "2026-07-20", "2026-08-07",
      "2026-08-17", "2026-10-12", "2026-11-02", "2026-11-16", "2026-12-08", "2026-12-25",
    ]);
  });

  it("traslada al lunes los festivos de la Ley Emiliani (2027)", () => {
    const h = colombianHolidays(2027);
    expect(h.has("2027-01-11")).toBe(true); // Reyes: 6 ene (miércoles) → lunes 11
    expect(h.has("2027-03-25")).toBe(true); // Jueves Santo
    expect(h.has("2027-03-26")).toBe(true); // Viernes Santo
  });
});
