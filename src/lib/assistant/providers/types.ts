import "server-only";
import { BUSINESS } from "@/content/business";
import { runTool, TOOL_STATUS, type ToolName } from "../tools";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type RunArgs = {
  /** Prompt de sistema estable (personalidad + conocimiento del spa). */
  system: string;
  /** Contexto que cambia en cada solicitud (fecha y hora actuales). */
  context: string;
  history: ChatTurn[];
  onText: (delta: string) => void;
  onStatus: (message: string) => void;
  /** Tokens consumidos en cada llamada al modelo (entrada + salida). */
  onUsage?: (tokens: number) => void;
  /** Cantidad de texto emitido hasta ahora (para poder deshacer un intento fallido). */
  checkpoint: () => number;
  /** Descarta el texto emitido después de `to` (el chat lo borra antes del reintento). */
  rewind: (to: number) => void;
};

/** Contrato que cumple cada proveedor de IA (Google, Anthropic, OpenAI…). */
export interface AssistantProvider {
  readonly id: string;
  readonly model: string;
  run(args: RunArgs): Promise<void>;
}

export const MAX_TOOL_ROUNDS = 3;

export const REFUSAL_TEXT = `Prefiero no responder a eso, pero con gusto te ayudo con todo lo relacionado con ${BUSINESS.name}: servicios, precios, horarios o tu reserva. 🌿`;

export type ToolCall = { id: string; name: string; input: unknown };
export type ToolOutcome = { id: string; name: string; content: string; isError: boolean };

/** Ejecuta en paralelo las herramientas pedidas por el modelo y avisa al usuario qué se está haciendo. */
export async function executeTools(calls: ToolCall[], onStatus: (m: string) => void): Promise<ToolOutcome[]> {
  const statuses = [...new Set(calls.map((c) => TOOL_STATUS[c.name as ToolName]).filter(Boolean))];
  for (const s of statuses) onStatus(s);
  return Promise.all(
    calls.map(async (c) => {
      const r = await runTool(c.name, c.input);
      return { id: c.id, name: c.name, content: r.content, isError: Boolean(r.isError) };
    }),
  );
}
