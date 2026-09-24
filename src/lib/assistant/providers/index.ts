import "server-only";
import { AnthropicProvider } from "./anthropic";
import { GoogleProvider } from "./google";
import { OpenAIProvider } from "./openai";
import type { AssistantProvider } from "./types";

export type { AssistantProvider, ChatTurn } from "./types";

/**
 * Proveedor de IA de Alma, elegido con AI_PROVIDER:
 *   google     → Gemini (GEMINI_API_KEY)
 *   anthropic  → Claude (ANTHROPIC_API_KEY)
 *   openai     → OpenAI (OPENAI_API_KEY)
 *   compatible → cualquier API compatible con OpenAI (AI_BASE_URL + AI_API_KEY)
 * Si AI_PROVIDER no está definido, se usa el primero que tenga clave configurada.
 * AI_MODEL permite cambiar el modelo sin tocar código. AI_FALLBACK_MODEL (Gemini) se usa
 * si el modelo principal está saturado; por defecto gemini-flash-latest.
 */
const DEFAULT_MODELS: Record<string, string> = {
  google: "gemini-flash-latest",
  anthropic: "claude-opus-5",
  openai: "gpt-5.4-mini",
};

let cached: AssistantProvider | null | undefined;

function detect(): string | undefined {
  const explicit = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (explicit) return explicit;
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) return "google";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.AI_BASE_URL) return "compatible";
  return undefined;
}

/** Devuelve el proveedor configurado, o null si no hay ninguna clave (Alma remite a WhatsApp). */
export function assistantProvider(): AssistantProvider | null {
  if (cached !== undefined) return cached;
  const id = detect();
  const model = process.env.AI_MODEL?.trim();

  switch (id) {
    case "google":
    case "gemini":
      cached =
        process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
          ? new GoogleProvider(model || DEFAULT_MODELS.google, process.env.AI_FALLBACK_MODEL?.trim() || DEFAULT_MODELS.google)
          : null;
      break;
    case "anthropic":
    case "claude":
      cached = process.env.ANTHROPIC_API_KEY
        ? new AnthropicProvider(
            model || DEFAULT_MODELS.anthropic,
            (process.env.ASSISTANT_EFFORT || "medium") as "low" | "medium" | "high",
          )
        : null;
      break;
    case "openai":
      cached = process.env.OPENAI_API_KEY
        ? new OpenAIProvider("openai", model || DEFAULT_MODELS.openai, { apiKey: process.env.OPENAI_API_KEY })
        : null;
      break;
    case "compatible":
      cached =
        process.env.AI_BASE_URL && model
          ? new OpenAIProvider("compatible", model, { apiKey: process.env.AI_API_KEY || "sin-clave", baseURL: process.env.AI_BASE_URL })
          : null;
      break;
    default:
      cached = null;
  }
  if (id && !cached) console.warn(`[assistant] AI_PROVIDER=${id} sin credenciales o modelo: Alma queda en modo WhatsApp.`);
  return cached;
}
