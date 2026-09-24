import { beforeAll, describe, expect, it } from "vitest";
import { runTool, TOOL_DEFS } from "@/lib/assistant/tools";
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
    const r = await runTool("cotizar", { servicios: ["masaje-aceites", "limpieza-facial"] });
    const data = JSON.parse(r.content);
    expect(data.total.replace(/\s/g, " ")).toMatch(/360\.000/);
    expect(data.duracion_total_min).toBe(180);
  });

  it("rechaza servicios inexistentes", async () => {
    const r = await runTool("cotizar", { servicios: ["spa-lunar"] });
    expect(r.isError).toBe(true);
  });

  it("genera un enlace de reserva precargado", async () => {
    const r = await runTool("crear_enlace_reserva", {
      servicios: ["ritual-sensorial"],
      fecha: "2026-10-05",
      hora: "10:00",
      profesional: "terapeuta-1",
    });
    expect(JSON.parse(r.content).enlace).toBe(
      "/reservar?servicios=ritual-sensorial&profesional=terapeuta-1&fecha=2026-10-05&hora=10%3A00",
    );
  });

  it("consulta disponibilidad real y limita el rango a 7 días", async () => {
    const from = addDays(localDate(new Date()), 1);
    const r = await runTool("consultar_disponibilidad", {
      servicios: ["masaje-aceites"],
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
