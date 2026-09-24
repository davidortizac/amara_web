import "server-only";
import { FinishReason, GoogleGenAI, type Content, type FunctionCall, type Part } from "@google/genai";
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

/** Gemini (Google AI Studio) con streaming y llamadas a funciones. */
export class GoogleProvider implements AssistantProvider {
  readonly id = "google";
  private client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY });

  constructor(readonly model: string) {}

  async run({ system, context, history, onText, onStatus }: RunArgs) {
    const contents: Content[] = history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const stream = await this.client.models.generateContentStream({
        model: this.model,
        contents,
        config: {
          systemInstruction: `${system}\n\n${context}`,
          tools: [{ functionDeclarations: FUNCTIONS }],
        },
      });

      // Se conservan las partes tal cual (incluidas las firmas de pensamiento),
      // porque Gemini las necesita de vuelta junto a las respuestas de funciones.
      const parts: Part[] = [];
      const calls: FunctionCall[] = [];
      let finish: FinishReason | undefined;
      let promptBlocked = false;
      for await (const chunk of stream) {
        if (chunk.promptFeedback?.blockReason) promptBlocked = true;
        const candidate = chunk.candidates?.[0];
        finish = candidate?.finishReason ?? finish;
        for (const part of candidate?.content?.parts ?? []) {
          parts.push(part);
          if (part.functionCall) calls.push(part.functionCall);
          else if (part.text && !part.thought) onText(part.text);
        }
      }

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
