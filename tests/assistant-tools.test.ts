import { beforeAll, describe, expect, it } from "vitest";
import { runTool, TOOL_DEFS, upcomingDate } from "@/lib/assistant/tools";
import { addDays, localDate } from "@/lib/time";

beforeAll(() => {
  process.env.CALENDAR_PROVIDER = "mock";
});

describe("herramientas de Alma", () => {
  it("declara las cuatro herramientas con esquema cerrado", () => {
    expect(TOOL_DEFS.map((t) => t.name)).toEqual(["cotizar", "consultar_disponibilidad", "crear_enlace_reserva", "consultar_reserva"]);
    for (const t of TOOL_DEFS) expect(t.parameters.additionalProperties).toBe(false);
  });

  it("cotiza un paquete con precios de lista", async () => {
    const r = await runTool("cotizar", { servicios: ["ritual-herbolario", "purificacion-profunda"] });
    const data = JSON.parse(r.content);
    expect(data.total.replace(/\s/g, " ")).toMatch(/320\.000/);
    expect(data.duracion_total_min).toBe(150);
  });

  it("rechaza servicios inexistentes", async () => {
    const r = await runTool("cotizar", { servicios: ["spa-lunar"] });
    expect(r.isError).toBe(true);
  });

  it("genera un enlace de reserva precargado", async () => {
    const fecha = addDays(localDate(new Date()), 10);
    const r = await runTool("crear_enlace_reserva", {
      servicios: ["ritual-luminoso"],
      fecha,
      hora: "10:00",
      profesional: "lina-ortiz",
    });
    expect(JSON.parse(r.content).enlace).toBe(
      `/reservar?servicios=ritual-luminoso&profesional=lina-ortiz&fecha=${fecha}&hora=10%3A00`,
    );
  });

  it("no ofrece reserva en línea de los rituales en pareja con una sola profesional", async () => {
    const link = await runTool("crear_enlace_reserva", { servicios: ["hechizo-herbal"] });
    expect(link.isError).toBe(true);
    const day = addDays(localDate(new Date()), 5);
    const slots = await runTool("consultar_disponibilidad", { servicios: ["hechizo-herbal"], fecha_desde: day });
    expect(slots.isError).toBe(true);
    expect(slots.content).toMatch(/WhatsApp/);
  });

  it("corrige el año cuando el modelo entrega una fecha pasada", async () => {
    expect(upcomingDate("2026-01-14", "2026-12-28")).toBe("2027-01-14");
    expect(upcomingDate("2025-12-30", "2026-12-28")).toBe("2026-12-30");
    expect(upcomingDate("2026-12-28", "2026-12-28")).toBe("2026-12-28");
    const soon = addDays(localDate(new Date()), 10);
    const wrong = `${Number(soon.slice(0, 4)) - 1}${soon.slice(4)}`;
    const ok = await runTool("crear_enlace_reserva", { servicios: ["ritual-luminoso"], fecha: wrong });
    expect(JSON.parse(ok.content).enlace).toContain(`fecha=${soon}`);
    const far = await runTool("crear_enlace_reserva", { servicios: ["ritual-luminoso"], fecha: addDays(soon, 200) });
    expect(far.isError).toBe(true);
  });

  it("consulta disponibilidad real y limita el rango a 7 días", async () => {
    const from = addDays(localDate(new Date()), 1);
    const r = await runTool("consultar_disponibilidad", {
      servicios: ["ritual-herbolario"],
      fecha_desde: from,
      fecha_hasta: addDays(from, 30),
    });
    const days = JSON.parse(r.content) as { fecha: string; horarios?: string[]; cerrado?: string }[];
    expect(days).toHaveLength(7);
    expect(days.some((d) => (d.horarios?.length ?? 0) > 0)).toBe(true);
  });

  it("no revela reservas sin el correo correcto", async () => {
    const r = await runTool("consultar_reserva", { codigo: "ABCD-EFGH", correo: "nadie@example.com" });
    expect(r.isError).toBe(true);
    expect(r.content).toMatch(/No encontramos/);
  });
});
