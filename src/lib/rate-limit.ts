import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Límites de solicitudes por IP.
 * En Cloudflare se usan los bindings de Rate Limiting (compartidos por todas las
 * instancias, ver wrangler.jsonc). Fuera de Cloudflare (next dev, pruebas) se usa
 * un contador en memoria con los mismos límites.
 */
export type Bucket = "general" | "chat" | "book" | "account";

const LIMITS: Record<Bucket, { binding: keyof CloudflareEnv; limit: number }> = {
  general: { binding: "RL_GENERAL", limit: 60 },
  chat: { binding: "RL_CHAT", limit: 15 },
  book: { binding: "RL_BOOK", limit: 3 },
  account: { binding: "RL_ACCOUNT", limit: 6 },
};
const WINDOW_MS = 60_000;

const memory = new Map<string, number[]>();

function memoryLimit(key: string, limit: number): boolean {
  const now = Date.now();
  const hits = (memory.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  const ok = hits.length < limit;
  if (ok) hits.push(now);
  memory.set(key, hits);
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.every((t) => now - t >= WINDOW_MS)) memory.delete(k);
  }
  return ok;
}

export async function rateLimit(bucket: Bucket, ip: string): Promise<boolean> {
  const { binding, limit } = LIMITS[bucket];
  const key = `${bucket}:${ip}`;
  try {
    const limiter = getCloudflareContext().env[binding] as RateLimit | undefined;
    if (limiter) return (await limiter.limit({ key })).success;
  } catch {
    // Sin contexto de Cloudflare: se usa el contador en memoria.
  }
  return memoryLimit(key, limit);
}

export function clientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}
