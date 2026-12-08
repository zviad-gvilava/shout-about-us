import { ask, toAssistantErrorCode, type AssistantEvent } from "@/lib/assistant/session";
import { errorResponse, readJson } from "@/lib/http/responses";
import { asOptionalString, asRecord, asString } from "@/lib/vendor/parse";
import { errorMessage } from "@/lib/reviews/messages";

const MAX_QUESTION_LENGTH = 2000;

function toLine(event: AssistantEvent): string {
  const payload = event.type === "error" ? { type: "error", message: errorMessage(event.code) } : event;
  return `${JSON.stringify(payload)}\n`;
}

export async function POST(request: Request) {
  const body = asRecord(await readJson(request));
  const question = asString(body.question).trim().slice(0, MAX_QUESTION_LENGTH);
  const sessionId = asOptionalString(body.sessionId);
  if (!question) return errorResponse("question_empty", 400);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of ask(question, sessionId)) controller.enqueue(encoder.encode(toLine(event)));
      } catch (error) {
        controller.enqueue(encoder.encode(toLine({ type: "error", code: toAssistantErrorCode(error) })));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
