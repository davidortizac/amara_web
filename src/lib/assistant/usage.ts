import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { CHAT_LIMITS } from "@/content/business";
import { sign } from "../signing";
import { addDays, localDate, toInstant } from "../time";

/**
 * Tope de consumo del asistente. Antes de llamar a la IA se RESERVA una
 * estimación de tokens y al terminar se ajusta con el consumo real; así ni las
 * solicitudes simultáneas ni las conexiones cortadas se saltan el límite.
 *
 * En Cloudflare los contadores viven en D1 (USAGE_DB). En desarrollo y pruebas
 * sin ese binding se usa memoria; en producción sin D1, Alma no llama a la IA.
 */
export type LimitReason = "visitante" | "presupuesto" | "sin-control";
export type Reservation = { ok: true; settle: (actualTokens: number, failed: boolean) => Promise<void> } | { ok: false; reason: LimitReason };

type Entry = { key: string; amount: number; expires: number };

const memory = new Map<string, number>();
let ready: Promise<unknown> | undefined;

function database(): D1Database | undefined {
  try {
    return getCloudflareContext().env.USAGE_DB;
  } catch {
    return undefined; // Fuera de Cloudflare (pruebas).
  }
}

function prepare(db: D1Database) {
  ready ??= db
    .batch([
      db.prepare("CREATE TABLE IF NOT EXISTS uso (clave TEXT PRIMARY KEY, total INTEGER NOT NULL, vence INTEGER NOT NULL)"),
      db.prepare("DELETE FROM uso WHERE vence < ?").bind(Math.floor(Date.now() / 1000)),
    ])
    .catch((err) => {
      ready = undefined;
      throw err;
    });
  return ready;
}

/** Suma de forma atómica y devuelve los totales resultantes. */
async function add(entries: Entry[]): Promise<number[]> {
  const db = database();
  if (!db) {
    if (process.env.NODE_ENV === "production") throw new Error("Falta el binding USAGE_DB");
    return entries.map((e) => {
      const total = Math.max(0, (memory.get(e.key) ?? 0) + e.amount);
      memory.set(e.key, total);
      return total;
    });
  }
  await prepare(db);
  const rows = await db.batch<{ total: number }>(
    entries.map((e) =>
      db
        .prepare(
          "INSERT INTO uso (clave, total, vence) VALUES (?1, MAX(0, ?2), ?3) ON CONFLICT (clave) DO UPDATE SET total = MAX(0, total + ?2) RETURNING total",
        )
        .bind(e.key, e.amount, e.expires),
    ),
  );
  return rows.map((r) => r.results[0].total);
}

/** Aproximación prudente: unos 3 caracteres por token en español, más la respuesta. */
export function estimateTokens(chars: number): number {
  return Math.ceil(chars / 3) + CHAT_LIMITS.maxOutputTokens;
}

export async function reserveUsage(ip: string, estimate: number, now = new Date()): Promise<Reservation> {
  const day = localDate(now);
  const month = day.slice(0, 7);
  const seconds = (date: string) => Math.floor(toInstant(date).getTime() / 1000);
  // La IP no se guarda: solo una huella firmada que cambia cada día.
  const visitor = { key: `visitante:${day}:${sign(`uso:${day}:${ip}`)}`, expires: seconds(addDays(day, 2)) };
  const daily = { key: `tokens-dia:${day}`, expires: seconds(addDays(day, 60)) };
  const monthly = { key: `tokens-mes:${month}`, expires: seconds(addDays(day, 400)) };

  try {
    const [messages, dayTotal, monthTotal] = await add([
      { ...visitor, amount: 1 },
      { ...daily, amount: estimate },
      { ...monthly, amount: estimate },
    ]);
    const overVisitor = messages > CHAT_LIMITS.messagesPerVisitorDay;
    if (overVisitor || dayTotal > CHAT_LIMITS.tokensPerDay || monthTotal > CHAT_LIMITS.tokensPerMonth) {
      await add([
        { ...visitor, amount: -1 },
        { ...daily, amount: -estimate },
        { ...monthly, amount: -estimate },
      ]);
      if (!overVisitor) console.warn(`[chat] presupuesto de tokens agotado (día ${dayTotal - estimate}, mes ${monthTotal - estimate})`);
      return { ok: false, reason: overVisitor ? "visitante" : "presupuesto" };
    }
  } catch (err) {
    console.error("[chat:uso]", err instanceof Error ? err.message : err);
    return { ok: false, reason: "sin-control" };
  }

  return {
    ok: true,
    settle: async (actual, failed) => {
      // Si falló o el proveedor no informó el consumo, se conserva al menos lo reservado.
      const charged = failed || actual <= 0 ? Math.max(actual, estimate) : actual;
      if (charged === estimate) return;
      const work = add([
        { ...daily, amount: charged - estimate },
        { ...monthly, amount: charged - estimate },
      ]).then(
        () => undefined,
        (err) => console.error("[chat:uso]", err instanceof Error ? err.message : err),
      );
      try {
        getCloudflareContext().ctx.waitUntil(work); // Termina aunque el visitante cierre la página.
      } catch {
        // Sin contexto de Cloudflare basta con esperar.
      }
      await work;
    },
  };
}
