import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GoogleProvider } from "@/lib/assistant/providers/google";
import { OpenAIProvider } from "@/lib/assistant/providers/openai";

/** Respuesta SSE como la que envían las APIs en modo streaming. */
function sse(events: unknown[], done = false) {
  const body = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("") + (done ? "data: [DONE]\n\n" : "");
  return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

const bodies: Record<string, unknown>[] = [];
function stubFetch(responses: Response[]) {
  const queue = [...responses];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: unknown, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body ?? "{}")));
      return queue.shift()!;
    }),
  );
}

async function runProvider(provider: { run: GoogleProvider["run"] }) {
  let text = "";
  const statuses: string[] = [];
  await provider.run({
    system: "sistema",
    context: "contexto",
    history: [{ role: "user", content: "¿Cuánto cuesta masaje y facial?" }],
    onText: (d) => (text += d),
    onStatus: (s) => statuses.push(s),
    checkpoint: () => text.length,
    rewind: (to) => (text = text.slice(0, to)),
  });
  return { text: text.trim(), statuses };
}

beforeEach(() => {
  bodies.length = 0;
  process.env.CALENDAR_PROVIDER = "mock";
  process.env.GEMINI_API_KEY = "test";
});
afterEach(() => vi.unstubAllGlobals());

describe("adaptador Gemini", () => {
  it("ejecuta la herramienta pedida y devuelve el resultado con la firma de pensamiento", async () => {
    stubFetch([
      sse([
        {
          candidates: [
            {
              content: {
                role: "model",
                parts: [{ functionCall: { name: "cotizar", args: { servicios: ["ritual-herbolario", "purificacion-profunda"] } }, thoughtSignature: "firma-123" }],
              },
              finishReason: "STOP",
            },
          ],
        },
      ]),
      sse([{ candidates: [{ content: { role: "model", parts: [{ text: "El total es $340.000." }] }, finishReason: "STOP" }] }]),
    ]);
    const { text, statuses } = await runProvider(new GoogleProvider("gemini-flash-latest"));
    expect(text).toBe("El total es $340.000.");
    expect(statuses).toEqual(["Preparando tu cotización…"]);

    const second = bodies[1] as { contents: { role: string; parts: Record<string, unknown>[] }[] };
    const [, modelTurn, toolTurn] = second.contents;
    expect(modelTurn.role).toBe("model");
    expect(modelTurn.parts[0].thoughtSignature).toBe("firma-123");
    const fr = toolTurn.parts[0].functionResponse as { name: string; response: { output: string } };
    expect(fr.name).toBe("cotizar");
    expect(JSON.parse(fr.response.output).duracion_total_min).toBe(150);
  });

  it("reintenta cuando Google está saturado (503) sin duplicar texto", async () => {
    stubFetch([
      new Response(JSON.stringify({ error: { code: 503, message: "high demand", status: "UNAVAILABLE" } }), { status: 503 }),
      sse([{ candidates: [{ content: { role: "model", parts: [{ text: "¡Hola! Con gusto te ayudo." }] }, finishReason: "STOP" }] }]),
    ]);
    const { text, statuses } = await runProvider(new GoogleProvider("gemini-flash-latest"));
    expect(text).toBe("¡Hola! Con gusto te ayudo.");
    expect(statuses).toContain("Un momento, por favor…");
    expect(bodies).toHaveLength(2);
  });

  it("si el stream se corta a mitad de respuesta, borra el texto parcial y reintenta", async () => {
    const cut = new Response('data: {"candidates":[{"content":{"role":"model","parts":[{"text":"Texto a me"}]}}]}\n\ndata: {"cand', {
      status: 200,
      headers: { "Content-Type": "text/event-stream" },
    });
    stubFetch([cut, sse([{ candidates: [{ content: { role: "model", parts: [{ text: "Respuesta completa." }] }, finishReason: "STOP" }] }])]);
    const { text } = await runProvider(new GoogleProvider("gemini-flash-latest"));
    expect(text).toBe("Respuesta completa.");
  });

  it("responde con cortesía si Gemini bloquea el contenido", async () => {
    stubFetch([sse([{ promptFeedback: { blockReason: "SAFETY" } }])]);
    const { text } = await runProvider(new GoogleProvider("gemini-flash-latest"));
    expect(text).toMatch(/Prefiero no responder/);
  });
});

describe("adaptador OpenAI / compatibles", () => {
  it("reconstruye la llamada a herramienta desde los fragmentos y continúa", async () => {
    const chunk = (delta: unknown, finish: string | null = null) => ({
      id: "x",
      object: "chat.completion.chunk",
      created: 0,
      model: "m",
      choices: [{ index: 0, delta, finish_reason: finish }],
    });
    stubFetch([
      sse(
        [
          chunk({ role: "assistant", tool_calls: [{ index: 0, id: "call_1", type: "function", function: { name: "cotizar", arguments: '{"servicios":' } }] }),
          chunk({ tool_calls: [{ index: 0, function: { arguments: '["ritual-porcelana"]}' } }] }),
          chunk({}, "tool_calls"),
        ],
        true,
      ),
      sse([chunk({ content: "Son $250.000." }), chunk({}, "stop")], true),
    ]);
    const { text, statuses } = await runProvider(
      new OpenAIProvider("compatible", "modelo-x", { apiKey: "k", baseURL: "https://ejemplo.test/v1" }),
    );
    expect(text).toBe("Son $250.000.");
    expect(statuses).toEqual(["Preparando tu cotización…"]);
    const msgs = (bodies[1] as { messages: { role: string; tool_call_id?: string; content: string }[] }).messages;
    const tool = msgs.find((m) => m.role === "tool")!;
    expect(tool.tool_call_id).toBe("call_1");
    expect(tool.content).toMatch(/250\.000/);
  });
});
