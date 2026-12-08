"use client";

import { useRef, useState } from "react";

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  error?: boolean;
}

type StreamLine =
  | { type: "session"; id: string }
  | { type: "text"; text: string }
  | { type: "tool"; name: string }
  | { type: "error"; message: string };

const NETWORK_ERROR = "We couldn't reach the assistant. Check your connection and try again.";

async function* readLines(response: Response): AsyncGenerator<StreamLine> {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) if (line.trim()) yield JSON.parse(line) as StreamLine;
  }
}

export function useAssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [activity, setActivity] = useState<string | null>(null);
  const sessionId = useRef<string | null>(null);

  const appendToAnswer = (text: string, error = false) =>
    setMessages((current) => {
      const last = current.at(-1);
      if (last?.role === "assistant" && !last.error && !error) {
        return [...current.slice(0, -1), { ...last, text: last.text + text }];
      }
      return [...current, { role: "assistant", text, error }];
    });

  const handleLine = (line: StreamLine) => {
    if (line.type === "session") sessionId.current = line.id;
    if (line.type === "tool") setActivity(line.name);
    if (line.type === "text") {
      setActivity(null);
      appendToAnswer(line.text);
    }
    if (line.type === "error") appendToAnswer(line.message, true);
  };

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy) return;
    setMessages((current) => [...current, { role: "user", text }]);
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, sessionId: sessionId.current }),
      });
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        appendToAnswer(body?.error?.message ?? NETWORK_ERROR, true);
      } else {
        for await (const line of readLines(response)) handleLine(line);
      }
    } catch {
      appendToAnswer(NETWORK_ERROR, true);
    } finally {
      setBusy(false);
      setActivity(null);
    }
  };

  const reset = () => {
    sessionId.current = null;
    setMessages([]);
  };

  return { messages, busy, activity, ask, reset };
}
