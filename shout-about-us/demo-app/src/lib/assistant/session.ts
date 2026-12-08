import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { runCustomTool } from "./tools";

export type AssistantEvent =
  | { type: "session"; id: string }
  | { type: "text"; text: string }
  | { type: "tool"; name: string }
  | { type: "error"; code: string };

export class AssistantError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = "AssistantError";
  }
}

const SESSION_BUDGET_CENTS = "200";

const IDLE_ERRORS: Record<string, string> = {
  budget_reached: "assistant_budget_reached",
  retries_exhausted: "assistant_busy",
  refusal: "assistant_failed",
};

function assistantIds() {
  const agentId = process.env.ASSISTANT_AGENT_ID;
  const environmentId = process.env.ASSISTANT_ENVIRONMENT_ID;
  if (!agentId || !environmentId) throw new AssistantError("assistant_not_configured");
  return { agentId, environmentId };
}

let client: Anthropic | null = null;

function anthropic(): Anthropic {
  try {
    client ??= new Anthropic();
    return client;
  } catch {
    throw new AssistantError("assistant_signed_out");
  }
}

export function toAssistantErrorCode(error: unknown): string {
  if (error instanceof AssistantError) return error.code;
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return "assistant_signed_out";
  }
  if (error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError) return "assistant_busy";
  return "assistant_failed";
}

async function createSession(): Promise<string> {
  const { agentId, environmentId } = assistantIds();
  const session = await anthropic().beta.sessions.create({
    agent: agentId,
    environment_id: environmentId,
    title: "Review inbox chat",
    budget: { type: "limit", max_list_cost: { amount: SESSION_BUDGET_CENTS, currency: "USD" } },
  });
  return session.id;
}

function withToday(question: string): string {
  return `Today is ${new Date().toISOString().slice(0, 10)}.\n\n${question}`;
}

async function answerCustomTool(sessionId: string, toolUseId: string, name: string, input: Record<string, unknown>) {
  const outcome = await runCustomTool(name, input);
  await anthropic().beta.sessions.events.send(sessionId, {
    events: [
      {
        type: "user.custom_tool_result",
        custom_tool_use_id: toolUseId,
        content: [{ type: "text", text: outcome.text }],
        is_error: outcome.isError,
      },
    ],
  });
}

/** Sends one question and yields the answer as it streams. Reuses the chat's session when one is given. */
export async function* ask(question: string, existingSessionId: string | null): AsyncGenerator<AssistantEvent> {
  const sessionId = existingSessionId ?? (await createSession());
  yield { type: "session", id: sessionId };

  const client = anthropic();
  const stream = await client.beta.sessions.events.stream(sessionId);
  await client.beta.sessions.events.send(sessionId, {
    events: [{ type: "user.message", content: [{ type: "text", text: withToday(question) }] }],
  });

  for await (const event of stream) {
    switch (event.type) {
      case "agent.message":
        for (const block of event.content) if (block.type === "text") yield { type: "text", text: block.text };
        break;
      case "agent.custom_tool_use":
        yield { type: "tool", name: event.name };
        await answerCustomTool(sessionId, event.id, event.name, event.input);
        break;
      case "agent.mcp_tool_use":
        yield { type: "tool", name: event.name };
        break;
      case "session.status_idle":
        if (event.stop_reason.type === "requires_action") break;
        if (event.stop_reason.type !== "end_turn") yield { type: "error", code: IDLE_ERRORS[event.stop_reason.type] ?? "assistant_failed" };
        return;
      case "session.status_terminated":
        yield { type: "error", code: "assistant_failed" };
        return;
    }
  }
}
