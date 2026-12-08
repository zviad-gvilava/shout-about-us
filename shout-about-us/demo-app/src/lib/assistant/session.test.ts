import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AssistantEvent } from "./session";

const fake = vi.hoisted(() => ({
  events: [] as unknown[],
  create: vi.fn(),
  send: vi.fn(),
  stream: vi.fn(),
}));

vi.mock("@anthropic-ai/sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@anthropic-ai/sdk")>();
  class FakeAnthropic extends actual.default {
    constructor() {
      super({ apiKey: "test-key" });
      Object.assign(this, {
        beta: {
          sessions: {
            create: fake.create,
            events: { send: fake.send, stream: fake.stream },
          },
        },
      });
    }
  }
  return { ...actual, default: FakeAnthropic };
});

const runCustomTool = vi.hoisted(() => vi.fn());
vi.mock("./tools", () => ({ runCustomTool }));

async function loadSession() {
  vi.resetModules();
  return import("./session");
}

async function collect(generator: AsyncGenerator<AssistantEvent>): Promise<AssistantEvent[]> {
  const events: AssistantEvent[] = [];
  for await (const event of generator) events.push(event);
  return events;
}

const idle = (type: string) => ({ type: "session.status_idle", stop_reason: { type } });
const text = (value: string) => ({ type: "agent.message", content: [{ type: "text", text: value }] });

beforeEach(() => {
  vi.stubEnv("ASSISTANT_AGENT_ID", "agent_test");
  vi.stubEnv("ASSISTANT_ENVIRONMENT_ID", "env_test");
  fake.events = [];
  fake.create.mockReset().mockResolvedValue({ id: "sesn_new" });
  fake.send.mockReset().mockResolvedValue({});
  fake.stream.mockReset().mockImplementation(async () => fake.events);
  runCustomTool.mockReset();
});

describe("ask", () => {
  it("creates a capped session, sends the question with today's date and streams the answer", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-08T09:00:00Z"), toFake: ["Date"] });
    fake.events = [text("Up to "), text("230 characters."), idle("end_turn")];
    const { ask } = await loadSession();

    const events = await collect(ask("What's the DoorDash limit?", null));

    expect(events).toEqual([
      { type: "session", id: "sesn_new" },
      { type: "text", text: "Up to " },
      { type: "text", text: "230 characters." },
    ]);
    expect(fake.create).toHaveBeenCalledWith(
      expect.objectContaining({
        agent: "agent_test",
        environment_id: "env_test",
        budget: { type: "limit", max_list_cost: { amount: "200", currency: "USD" } },
      }),
    );
    expect(fake.send.mock.calls[0]).toEqual([
      "sesn_new",
      { events: [{ type: "user.message", content: [{ type: "text", text: "Today is 2026-12-08.\n\nWhat's the DoorDash limit?" }] }] },
    ]);
    vi.useRealTimers();
  });

  it("opens the stream before sending the question", async () => {
    fake.events = [idle("end_turn")];
    const { ask } = await loadSession();
    await collect(ask("Hi", "sesn_existing"));
    expect(fake.stream.mock.invocationCallOrder[0]).toBeLessThan(fake.send.mock.invocationCallOrder[0]);
  });

  it("reuses an existing chat session", async () => {
    fake.events = [idle("end_turn")];
    const { ask } = await loadSession();
    const events = await collect(ask("Hi", "sesn_existing"));
    expect(fake.create).not.toHaveBeenCalled();
    expect(events[0]).toEqual({ type: "session", id: "sesn_existing" });
  });

  it("answers review tool calls and keeps listening while the agent waits", async () => {
    runCustomTool.mockResolvedValue({ text: '{"reviews":[]}', isError: false });
    fake.events = [
      { type: "agent.custom_tool_use", id: "sevt_1", name: "list_reviews", input: { page: 1 } },
      idle("requires_action"),
      { type: "agent.mcp_tool_use", id: "sevt_2", name: "search" },
      text("No reviews."),
      idle("end_turn"),
    ];
    const { ask } = await loadSession();

    const events = await collect(ask("Any reviews?", "sesn_1"));

    expect(runCustomTool).toHaveBeenCalledWith("list_reviews", { page: 1 });
    expect(fake.send).toHaveBeenLastCalledWith("sesn_1", {
      events: [
        {
          type: "user.custom_tool_result",
          custom_tool_use_id: "sevt_1",
          content: [{ type: "text", text: '{"reviews":[]}' }],
          is_error: false,
        },
      ],
    });
    expect(events.slice(1)).toEqual([
      { type: "tool", name: "list_reviews" },
      { type: "tool", name: "search" },
      { type: "text", text: "No reviews." },
    ]);
  });

  it.each([
    ["budget_reached", "assistant_budget_reached"],
    ["retries_exhausted", "assistant_busy"],
    ["refusal", "assistant_failed"],
    ["something_new", "assistant_failed"],
  ])("reports a %s stop as %s", async (stopReason, code) => {
    fake.events = [idle(stopReason), text("never reached")];
    const { ask } = await loadSession();
    const events = await collect(ask("Hi", "sesn_1"));
    expect(events.at(-1)).toEqual({ type: "error", code });
  });

  it("reports a terminated session as a failure", async () => {
    fake.events = [{ type: "session.status_terminated" }];
    const { ask } = await loadSession();
    expect((await collect(ask("Hi", "sesn_1"))).at(-1)).toEqual({ type: "error", code: "assistant_failed" });
  });

  it("refuses to start when the assistant isn't set up", async () => {
    vi.stubEnv("ASSISTANT_AGENT_ID", "");
    const { ask, toAssistantErrorCode } = await loadSession();
    const error = await collect(ask("Hi", null)).catch((caught: unknown) => caught);
    expect(toAssistantErrorCode(error)).toBe("assistant_not_configured");
    expect(fake.create).not.toHaveBeenCalled();
  });
});

describe("toAssistantErrorCode", () => {
  it("maps Claude API errors to friendly codes", async () => {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const { toAssistantErrorCode } = await loadSession();
    const apiError = (status: number) => Anthropic.APIError.generate(status, { error: {} }, "x", new Headers());

    expect(toAssistantErrorCode(apiError(401))).toBe("assistant_signed_out");
    expect(toAssistantErrorCode(apiError(403))).toBe("assistant_signed_out");
    expect(toAssistantErrorCode(apiError(429))).toBe("assistant_busy");
    expect(toAssistantErrorCode(apiError(500))).toBe("assistant_busy");
    expect(toAssistantErrorCode(new Error("boom"))).toBe("assistant_failed");
  });
});
