import { describe, expect, it } from "vitest";
import { SCHEDULE } from "@/content/business";
import type { Professional } from "@/content/professionals";
import { getService } from "@/content/services";
import { daySlots as slotsFor, type BusyBlock, type VisitItem } from "@/lib/scheduling";
import { toInstant } from "@/lib/time";

const item = (id: string, professionalId?: string): VisitItem => ({ service: getService(id)!, professionalId });
// Equipo de prueba: el motor debe funcionar con varias personas aunque hoy atienda una.
const pro = (id: string, skills: Professional["skills"]): Professional => ({ id, skills, name: id, role: "", bio: "", years: 1, experience: "", specialties: [], initials: "" });
const TEAM = [pro("terapeuta-1", ["masaje"]), pro("terapeuta-2", ["masaje"]), pro("esteticista-1", ["facial", "corporal", "masaje"])];
const daySlots = (date: string, items: VisitItem[], busy: BusyBlock[], now: Date) => slotsFor(date, items, busy, now, SCHEDULE, TEAM);
// Lunes 5 de octubre de 2026, consultado el jueves anterior.
const DAY = "2026-10-05";
const NOW = toInstant("2026-10-01", "09:00");

describe("disponibilidad", () => {
  it("ofrece horarios de 11:00 a 17:00 cada 30 minutos en día hábil libre", () => {
    const day = daySlots(DAY, [item("purificacion-profunda")], [], NOW);
    expect(day.slots[0].time).toBe("11:00");
    expect(day.slots.at(-1)!.time).toBe("17:00");
    expect(day.slots).toHaveLength(13);
  });

  it("cierra fines de semana y festivos", () => {
    expect(daySlots("2026-10-03", [item("purificacion-profunda")], [], NOW).closed).toBe("fin-de-semana");
    expect(daySlots("2026-10-12", [item("purificacion-profunda")], [], NOW).closed).toBe("festivo");
  });

  it("exige 24 horas de antelación, sola o en paquete", () => {
    const now = toInstant(DAY, "12:10");
    for (const items of [[item("ritual-luminoso")], [item("calma-compartida")], [item("ritual-luminoso"), item("calma-compartida")]]) {
      expect(daySlots(DAY, items, [], now).slots).toHaveLength(0);
      expect(daySlots("2026-10-06", items, [], now).slots[0].time).toBe("12:30");
    }
  });

  it("permite reservar hasta un mes en adelante", () => {
    expect(daySlots("2026-10-30", [item("ritual-luminoso")], [], toInstant("2026-09-30", "09:00")).slots).not.toHaveLength(0);
    expect(daySlots("2026-10-30", [item("ritual-luminoso")], [], toInstant("2026-09-29", "09:00")).closed).toBe("fuera-de-rango");
  });

  it("un paquete de 4 horas inicia a más tardar a las 4:00 p. m.", () => {
    const four = [item("escultura-total"), item("ritual-luminoso"), item("ritual-herbolario")];
    expect(daySlots(DAY, four, [], NOW).slots.at(-1)!.time).toBe("16:00");
    expect(daySlots(DAY, [item("escultura-total")], [], NOW).slots.at(-1)!.time).toBe("17:00");
  });

  it("deja 30 minutos entre citas, antes y después", () => {
    const busy: BusyBlock[] = [{ start: toInstant(DAY, "13:30"), end: toInstant(DAY, "14:30"), professionals: ["esteticista-1"] }];
    const times = daySlots(DAY, [item("ritual-luminoso")], busy, NOW).slots.map((s) => s.time);
    expect(times).toEqual(["11:00", "11:30", "12:00", "15:00", "15:30", "16:00", "16:30", "17:00"]);
  });

  it("un evento personal del propietario bloquea a todo el equipo", () => {
    const busy: BusyBlock[] = [{ start: toInstant(DAY, "13:00"), end: toInstant(DAY, "14:00"), professionals: "all" }];
    const times = daySlots(DAY, [item("purificacion-profunda")], busy, NOW).slots.map((s) => s.time);
    expect(times).toContain("11:00"); // termina 12:30 + 30 min de pausa
    expect(times).not.toContain("11:30");
    expect(times).not.toContain("14:00");
    expect(times).toContain("14:30"); // 14:00 + 30 min de pausa
  });

  it("el masaje en pareja necesita dos terapeutas libres", () => {
    const busy: BusyBlock[] = [
      { start: toInstant(DAY, "08:00"), end: toInstant(DAY, "12:30"), professionals: ["terapeuta-1", "terapeuta-2"] },
    ];
    const day = daySlots(DAY, [item("hechizo-herbal")], busy, NOW);
    // Solo queda la esteticista con habilidad de masaje: no alcanza hasta la 1:00 p. m..
    expect(day.slots[0].time).toBe("13:00");
    expect(day.slots[0].segments[0].professionalIds).toHaveLength(2);
  });

  it("respeta el profesional elegido por el cliente", () => {
    const busy: BusyBlock[] = [{ start: toInstant(DAY, "08:00"), end: toInstant(DAY, "12:00"), professionals: ["terapeuta-1"] }];
    const day = daySlots(DAY, [item("ritual-herbolario", "terapeuta-1")], busy, NOW);
    expect(day.slots[0].time).toBe("12:30");
    expect(day.slots[0].segments[0].professionalIds).toEqual(["terapeuta-1"]);
  });

  it("encadena servicios de un paquete con profesionales distintos", () => {
    const day = daySlots(DAY, [item("purificacion-profunda"), item("ritual-herbolario", "terapeuta-1")], [], NOW);
    const slot = day.slots.find((s) => s.time === "11:00")!;
    expect(slot.segments[0].professionalIds).toEqual(["esteticista-1"]);
    expect(slot.segments[1].professionalIds).toEqual(["terapeuta-1"]);
    expect(slot.segments[1].start.toISOString()).toBe(toInstant(DAY, "12:30").toISOString());
  });
});
