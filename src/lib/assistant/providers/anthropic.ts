import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { CHAT_LIMITS } from "@/content/business";
import { TOOL_DEFS } from "../tools";
import { executeTools, MAX_TOOL_ROUNDS, REFUSAL_TEXT, type AssistantProvider, type RunArgs } from "./types";

/**
 * Si hubo un cambio de modelo a mitad de respuesta (fallback), los bloques de
 * razonamiento y tool_use previos al marcador no deben reenviarse.
 */
function echoable(content: Anthropic.Beta.BetaContentBlock[]): Anthropic.Beta.BetaContentBlockParam[] {
  const lastFallback = content.map((b) => b.type).lastIndexOf("fallback");
  if (lastFallback < 0) return content as Anthropic.Beta.BetaContentBlockParam[];
  return content.filter(
    (b, i) => i > lastFallback || !["thinking", "redacted_thinking", "tool_use", "fallback"].includes(b.type),
  ) as Anthropic.Beta.BetaContentBlockParam[];
}

const TOOLS: Anthropic.Beta.BetaTool[] = TOOL_DEFS.map((t) => ({
  name: t.name,
  description: t.description,
  input_schema: t.parameters,
  eager_input_streaming: true,
}));

/** Claude (Anthropic) con streaming, pensamiento adaptativo y fallback del servidor. */
export class AnthropicProvider implements AssistantProvider {
  readonly id = "anthropic";
  private client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  constructor(
    readonly model: string,
    private readonly effort: "low" | "medium" | "high",
  ) {}

  async run({ system, context, history, onText, onStatus, onUsage }: RunArgs) {
    const systemBlocks: Anthropic.Beta.BetaTextBlockParam[] = [
      // Bloque estable: se cachea entre conversaciones.
      { type: "text", text: system, cache_control: { type: "ephemeral" } },
      { type: "text", text: context },
    ];
    const messages: Anthropic.Beta.BetaMessageParam[] = history.map((m) => ({ role: m.role, content: m.content }));

    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const stream = this.client.beta.messages.stream({
        model: this.model,
        max_tokens: CHAT_LIMITS.maxOutputTokens * 2,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive" },
        output_config: { effort: this.effort },
        system: systemBlocks,
        tools: TOOLS,
        messages,
      });
      stream.on("text", onText);

      let message: Anthropic.Beta.BetaMessage;
      try {
        message = await stream.finalMessage();
      } catch (err) {
        // Entrada de herramienta no parseable: se reintenta el turno.
        if (err instanceof Anthropic.APIError || round === MAX_TOOL_ROUNDS) throw err;
        continue;
      }

      const u = message.usage;
      onUsage?.(u.input_tokens + u.output_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0));

      if (message.stop_reason === "refusal") {
        onText(REFUSAL_TEXT);
        return;
      }
      const toolUses = message.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      if (message.stop_reason !== "tool_use" || toolUses.length === 0 || round === MAX_TOOL_ROUNDS) return;

      messages.push({ role: "assistant", content: echoable(message.content) });
      const results = await executeTools(
        toolUses.map((t) => ({ id: t.id, name: t.name, input: t.input })),
        onStatus,
      );
      messages.push({
        role: "user",
        content: results.map((r) => ({ type: "tool_result", tool_use_id: r.id, content: r.content, is_error: r.isError })),
      });
      onText("\n\n");
    }
  }
}
