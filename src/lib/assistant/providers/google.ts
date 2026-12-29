import "server-only";
import { ApiError, FinishReason, GoogleGenAI, type Content, type FunctionCall, type Part } from "@google/genai";
import { CHAT_LIMITS } from "@/content/business";
import { TOOL_DEFS } from "../tools";
import { executeTools, MAX_TOOL_ROUNDS, REFUSAL_TEXT, type AssistantProvider, type RunArgs } from "./types";

const FUNCTIONS = TOOL_DEFS.map((t) => ({
  name: t.name,
  description: t.description,
  parametersJsonSchema: t.parameters,
}));

const BLOCKED = new Set<FinishReason | undefined>([
  FinishReason.SAFETY,
  FinishReason.PROHIBITED_CONTENT,
  FinishReason.BLOCKLIST,
  FinishReason.SPII,
]);

/** Saturación o fallas temporales de Google (vale la pena reintentar). */
function isTransient(err: unknown): boolean {
  if (err instanceof ApiError) return [429, 500, 502, 503, 504].includes(err.status);
  // Un corte a mitad del stream llega como JSON incompleto.
  return err instanceof Error && /Incomplete JSON|fetch failed|network/i.test(err.message);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type RoundResult = { parts: Part[]; calls: FunctionCall[]; finish?: FinishReason; promptBlocked: boolean };

/** Gemini (Google AI Studio) con streaming, llamadas a funciones, reintentos y modelo de respaldo. */
export class GoogleProvider implements AssistantProvider {
  readonly id = "google";
  private client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY });

  constructor(
    readonly model: string,
    /** Modelo alterno si el principal está saturado (AI_FALLBACK_MODEL). */
    private readonly fallbackModel?: string,
  ) {}

  /** Una vuelta de conversación con streaming. Emite texto a medida que llega. */
  private async round(model: string, contents: Content[], systemInstruction: string, onText: (d: string) => void, emitted: { value: boolean }, onUsage?: (tokens: number) => void): Promise<RoundResult> {
    const stream = await this.client.models.generateContentStream({
      model,
      contents,
      config: { systemInstruction, maxOutputTokens: CHAT_LIMITS.maxOutputTokens, tools: [{ functionDeclarations: FUNCTIONS }] },
    });
    // Se conservan las partes tal cual (incluidas las firmas de pensamiento),
    // porque Gemini las necesita de vuelta junto a las respuestas de funciones.
    const result: RoundResult = { parts: [], calls: [], promptBlocked: false };
    let tokens = 0;
    for await (const chunk of stream) {
      // Cada fragmento trae el acumulado de esta llamada.
      tokens = chunk.usageMetadata?.totalTokenCount ?? tokens;
      if (chunk.promptFeedback?.blockReason) result.promptBlocked = true;
      const candidate = chunk.candidates?.[0];
      result.finish = candidate?.finishReason ?? result.finish;
      for (const part of candidate?.content?.parts ?? []) {
        result.parts.push(part);
        if (part.functionCall) result.calls.push(part.functionCall);
        else if (part.text && !part.thought) {
          emitted.value = true;
          onText(part.text);
        }
      }
    }
    if (tokens) onUsage?.(tokens);
    return result;
  }

  /** Reintenta ante saturación o cortes del stream y luego prueba el modelo de respaldo. */
  private async roundWithRetry(contents: Content[], systemInstruction: string, args: RunArgs) {
    const { onText, onStatus } = args;
    const models = [this.model, ...(this.fallbackModel && this.fallbackModel !== this.model ? [this.fallbackModel] : [])];
    let lastError: unknown;
    for (const model of models) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const emitted = { value: false };
        const mark = args.checkpoint();
        try {
          return await this.round(model, contents, systemInstruction, onText, emitted, args.onUsage);
        } catch (err) {
          lastError = err;
          if (!isTransient(err)) throw err;
          // Si el corte llegó con texto a medias, se borra antes de reintentar.
          if (emitted.value) args.rewind(mark);
          console.warn(`[assistant:google] ${model} no disponible (intento ${attempt + 1}):`, err instanceof Error ? err.message.slice(0, 120) : err);
          if (attempt === 0) onStatus("Un momento, por favor…");
          await sleep(700 * 2 ** attempt);
        }
      }
    }
    throw lastError;
  }

  async run(args: RunArgs) {
    const { system, context, history, onText, onStatus } = args;
    const contents: Content[] = history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const systemInstruction = `${system}\n\n${context}`;
    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const { parts, calls, finish, promptBlocked } = await this.roundWithRetry(contents, systemInstruction, args);

      if (promptBlocked || BLOCKED.has(finish)) {
        onText(REFUSAL_TEXT);
        return;
      }
      if (calls.length === 0 || round === MAX_TOOL_ROUNDS) return;

      contents.push({ role: "model", parts });
      const results = await executeTools(
        calls.map((c, i) => ({ id: c.id ?? `call_${round}_${i}`, name: c.name ?? "", input: c.args ?? {} })),
        onStatus,
      );
      contents.push({
        role: "user",
        parts: results.map((r, i) => ({
          functionResponse: {
            id: calls[i].id,
            name: r.name,
            response: r.isError ? { error: r.content } : { output: r.content },
          },
        })),
      });
      onText("\n\n");
    }
  }
}
