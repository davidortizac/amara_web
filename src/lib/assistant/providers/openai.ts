import "server-only";
import OpenAI from "openai";
import { CHAT_LIMITS } from "@/content/business";
import { TOOL_DEFS } from "../tools";
import { executeTools, MAX_TOOL_ROUNDS, REFUSAL_TEXT, type AssistantProvider, type RunArgs } from "./types";

const TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = TOOL_DEFS.map((t) => ({
  type: "function",
  function: { name: t.name, description: t.description, parameters: t.parameters },
}));

/**
 * OpenAI y cualquier servicio compatible con la API de Chat Completions
 * (OpenRouter, DeepSeek, Groq, Mistral, Together, Ollama…) usando AI_BASE_URL.
 */
export class OpenAIProvider implements AssistantProvider {
  private client: OpenAI;

  constructor(
    readonly id: string,
    readonly model: string,
    opts: { apiKey?: string; baseURL?: string },
  ) {
    this.client = new OpenAI({ apiKey: opts.apiKey, baseURL: opts.baseURL });
  }

  async run({ system, context, history, onText, onStatus, onUsage }: RunArgs) {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: `${system}\n\n${context}` },
      ...history.map((m) => ({ role: m.role, content: m.content })),
    ];

    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: TOOLS,
        stream: true,
        stream_options: { include_usage: true },
        max_completion_tokens: CHAT_LIMITS.maxOutputTokens,
      });

      let text = "";
      let finish: string | null = null;
      const calls = new Map<number, { id: string; name: string; args: string }>();
      for await (const chunk of stream) {
        if (chunk.usage) onUsage?.(chunk.usage.total_tokens);
        const choice = chunk.choices[0];
        if (!choice) continue;
        if (choice.delta.content) {
          text += choice.delta.content;
          onText(choice.delta.content);
        }
        for (const tc of choice.delta.tool_calls ?? []) {
          const cur = calls.get(tc.index) ?? { id: "", name: "", args: "" };
          if (tc.id) cur.id = tc.id;
          if (tc.function?.name) cur.name += tc.function.name;
          if (tc.function?.arguments) cur.args += tc.function.arguments;
          calls.set(tc.index, cur);
        }
        finish = choice.finish_reason ?? finish;
      }

      if (finish === "content_filter") {
        onText(REFUSAL_TEXT);
        return;
      }
      if (calls.size === 0 || round === MAX_TOOL_ROUNDS) return;

      const list = [...calls.values()].map((c, i) => ({ ...c, id: c.id || `call_${round}_${i}` }));
      messages.push({
        role: "assistant",
        content: text || null,
        tool_calls: list.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.args || "{}" } })),
      });
      const results = await executeTools(
        list.map((c) => {
          let input: unknown = {};
          try {
            input = JSON.parse(c.args || "{}");
          } catch {
            input = { INVALID_JSON: c.args };
          }
          return { id: c.id, name: c.name, input };
        }),
        onStatus,
      );
      for (const r of results) {
        messages.push({ role: "tool", tool_call_id: r.id, content: r.isError ? `ERROR: ${r.content}` : r.content });
      }
      onText("\n\n");
    }
  }
}
