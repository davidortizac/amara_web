import { describe, expect, it } from "vitest";
import { CHAT_LIMITS } from "@/content/business";
import { reserveUsage } from "@/lib/assistant/usage";

// Cada prueba usa un mes distinto para no compartir contadores.
const at = (date: string) => new Date(`${date}T15:00:00Z`);

describe("tope de consumo del chat", () => {
  it("limita los mensajes diarios de un visitante sin afectar a otros", async () => {
    const now = at("2030-01-10");
    for (let i = 0; i < CHAT_LIMITS.messagesPerVisitorDay; i++) expect((await reserveUsage("a", 10, now)).ok).toBe(true);
    expect(await reserveUsage("a", 10, now)).toEqual({ ok: false, reason: "visitante" });
    expect((await reserveUsage("b", 10, now)).ok).toBe(true);
    expect((await reserveUsage("a", 10, at("2030-01-11"))).ok).toBe(true);
  });

  it("corta al agotar el presupuesto diario, también con solicitudes simultáneas", async () => {
    const now = at("2030-02-10");
    const share = CHAT_LIMITS.tokensPerDay / 4;
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => reserveUsage(`v${i}`, share, now)));
    expect(results.filter((r) => r.ok).length).toBeLessThanOrEqual(4);
    expect((await reserveUsage("otro", CHAT_LIMITS.tokensPerDay, now)).ok).toBe(false);
  });

  it("ajusta la reserva al consumo real y cobra lo reservado si falla", async () => {
    const now = at("2030-03-10");
    const half = CHAT_LIMITS.tokensPerDay / 2;
    const first = await reserveUsage("a", half + 1, now);
    if (!first.ok) throw new Error("debía permitir");
    expect((await reserveUsage("a", half, now)).ok).toBe(false);
    await first.settle(1_000, false);
    const second = await reserveUsage("a", half + 1, now);
    if (!second.ok) throw new Error("debía permitir");
    await second.settle(0, true);
    expect((await reserveUsage("a", half, now)).ok).toBe(false);
  });

  it("respeta el tope mensual", async () => {
    const days = Math.ceil(CHAT_LIMITS.tokensPerMonth / CHAT_LIMITS.tokensPerDay);
    for (let d = 1; d <= days; d++) {
      expect((await reserveUsage("a", CHAT_LIMITS.tokensPerDay, at(`2030-05-${String(d).padStart(2, "0")}`))).ok).toBe(true);
    }
    expect(await reserveUsage("a", CHAT_LIMITS.tokensPerDay, at("2030-05-28"))).toEqual({ ok: false, reason: "presupuesto" });
  });
});
