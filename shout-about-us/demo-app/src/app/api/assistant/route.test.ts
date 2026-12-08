import { beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest } from "../../../../test/helpers/route";
import { POST } from "./route";

const session = vi.hoisted(() => ({ ask: vi.fn(), toAssistantErrorCode: vi.fn() }));
vi.mock("@/lib/assistant/session", () => session);

async function readLines(response: Response) {
  const text = await response.text();
  return text.trim().split("\n").map((line) => JSON.parse(line));
}

beforeEach(() => {
  session.ask.mockReset();
  session.toAssistantErrorCode.mockReset();
});

describe("POST /api/assistant", () => {
  it("streams the answer as JSON lines", async () => {
    session.ask.mockImplementation(async function* () {
      yield { type: "session", id: "sesn_1" };
      yield { type: "tool", name: "list_reviews" };
      yield { type: "text", text: "All good." };
    });

    const response = await POST(jsonRequest("/api/assistant", { question: "  How are we doing?  ", sessionId: "sesn_1" }));

    expect(response.headers.get("Content-Type")).toContain("application/x-ndjson");
    expect(session.ask).toHaveBeenCalledWith("How are we doing?", "sesn_1");
    expect(await readLines(response)).toEqual([
      { type: "session", id: "sesn_1" },
      { type: "tool", name: "list_reviews" },
      { type: "text", text: "All good." },
    ]);
  });

  it("turns error events into plain-language messages", async () => {
    session.ask.mockImplementation(async function* () {
      yield { type: "error", code: "assistant_budget_reached" };
    });
    const lines = await readLines(await POST(jsonRequest("/api/assistant", { question: "Hi" })));
    expect(lines).toEqual([{ type: "error", message: expect.stringMatching(/spending limit/) }]);
  });

  it("reports a failure to start as a friendly message", async () => {
    session.ask.mockImplementation(async function* () {
      throw new Error("missing ids");
    });
    session.toAssistantErrorCode.mockReturnValue("assistant_not_configured");

    const lines = await readLines(await POST(jsonRequest("/api/assistant", { question: "Hi" })));

    expect(lines).toEqual([{ type: "error", message: expect.stringMatching(/isn't set up yet/) }]);
  });

  it("rejects an empty question without starting a session", async () => {
    const response = await POST(jsonRequest("/api/assistant", { question: "   " }));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("question_empty");
    expect(session.ask).not.toHaveBeenCalled();
  });

  it("caps very long questions", async () => {
    session.ask.mockImplementation(async function* () {});
    await POST(jsonRequest("/api/assistant", { question: "q".repeat(5000) }));
    expect(session.ask.mock.calls[0][0]).toHaveLength(2000);
  });

  it("treats a body that isn't JSON as an empty question", async () => {
    const response = await POST(jsonRequest("/api/assistant", "not json"));
    expect(response.status).toBe(400);
  });
});
