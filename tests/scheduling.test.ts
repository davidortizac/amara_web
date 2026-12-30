import { describe, expect, it } from "vitest";
import { SCHEDULE } from "@/content/business";
import type { Professional } from "@/content/professionals";
import { getService } from "@/content/services";
import { daySlots as slotsFor, type BusyBlock, type VisitItem } from "@/lib/scheduling";
import { toInstant } from "@/lib/time";

const item = (id: string, professionalId?: string): VisitItem => ({ service: getService(id)!, professionalId });
// Equipo de prueba: el motor debe funcionar con varias personas aunque hoy atienda una.
const pro = (id: string, skills: Professional["skills"]): Professional => ({ id, skills, name: id, role: "", bio: "", years: 1, specialties: [], initials: "" });
const TEAM = [pro("terapeuta-1", ["masaje"]), pro("terapeuta-2", ["masaje"]), pro("esteticista-1", ["facial", "corporal", "masaje"])];
const daySlots = (date: string, items: VisitItem[], busy: BusyBlock[], now: Date) => slotsFor(date, items, busy, now, SCHEDULE, TEAM);
// Lunes 5 de octubre de 2026, consultado el jueves anterior.
const DAY = "2026-10-05";
const NOW = toInstant("2026-10-01", "09:00");

describe("disponibilidad", () => {
  it("ofrece horarios de 8:00 a 17:00 cada 30 minutos en día hábil libre", () => {
    const day = daySlots(DAY, [item("purificacion-profunda")], [], NOW);
    expect(day.slots[0].time).toBe("08:00");
    expect(day.slots.at(-1)!.time).toBe("17:00");
    expect(day.slots).toHaveLength(19);
  });

  it("cierra fines de semana y festivos", () => {
    expect(daySlots("2026-10-03", [item("purificacion-profunda")], [], NOW).closed).toBe("fin-de-semana");
    expect(daySlots("2026-10-12", [item("purificacion-profunda")], [], NOW).closed).toBe("festivo");
  });

  it("respeta la antelación mínima el mismo día", () => {
    const day = daySlots(DAY, [item("purificacion-profunda")], [], toInstant(DAY, "10:10"));
    expect(day.slots[0].time).toBe("13:30");
  });

  it("un evento personal del propietario bloquea a todo el equipo", () => {
    const busy: BusyBlock[] = [{ start: toInstant(DAY, "12:00"), end: toInstant(DAY, "13:00"), professionals: "all" }];
    const times = daySlots(DAY, [item("purificacion-profunda")], busy, NOW).slots.map((s) => s.time);
    expect(times).not.toContain("11:00"); // terminaría 12:30
    expect(times).not.toContain("12:30");
    expect(times).toContain("13:30"); // 13:00 + 15 min de pausa
  });

  it("el masaje en pareja necesita dos terapeutas libres", () => {
    const busy: BusyBlock[] = [
      { start: toInstant(DAY, "08:00"), end: toInstant(DAY, "12:00"), professionals: ["terapeuta-1", "terapeuta-2"] },
    ];
    const day = daySlots(DAY, [item("hechizo-herbal")], busy, NOW);
    // Solo queda la esteticista con habilidad de masaje: no alcanza hasta las 12:15.
    expect(day.slots[0].time).toBe("12:30");
    expect(day.slots[0].segments[0].professionalIds).toHaveLength(2);
  });

  it("los rituales en pareja exigen 24 horas de antelación, también dentro de un paquete", () => {
    const now = toInstant("2026-10-05", "10:10");
    const pair = item("calma-compartida");
    expect(daySlots("2026-10-05", [pair], [], now).slots).toHaveLength(0);
    expect(daySlots("2026-10-06", [pair], [], now).slots[0].time).toBe("10:30");
    expect(daySlots("2026-10-06", [item("ritual-luminoso"), pair], [], now).slots[0].time).toBe("10:30");
    expect(daySlots("2026-10-06", [item("ritual-luminoso")], [], now).slots[0].time).toBe("08:00");
  });

  it("respeta el profesional elegido por el cliente", () => {
    const busy: BusyBlock[] = [{ start: toInstant(DAY, "08:00"), end: toInstant(DAY, "10:00"), professionals: ["terapeuta-1"] }];
    const day = daySlots(DAY, [item("ritual-herbolario", "terapeuta-1")], busy, NOW);
    expect(day.slots[0].time).toBe("10:30");
    expect(day.slots[0].segments[0].professionalIds).toEqual(["terapeuta-1"]);
  });

  it("encadena servicios de un paquete con profesionales distintos", () => {
    const day = daySlots(DAY, [item("purificacion-profunda"), item("ritual-herbolario", "terapeuta-1")], [], NOW);
    const slot = day.slots.find((s) => s.time === "09:00")!;
    expect(slot.segments[0].professionalIds).toEqual(["esteticista-1"]);
    expect(slot.segments[1].professionalIds).toEqual(["terapeuta-1"]);
    expect(slot.segments[1].start.toISOString()).toBe(toInstant(DAY, "10:30").toISOString());
  });
});
