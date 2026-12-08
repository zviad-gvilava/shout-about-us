"use client";

import { ArrowUp, BookOpen, LoaderCircle, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ChatMessage, useAssistantChat } from "@/hooks/useAssistantChat";
import { cn } from "@/lib/utils";
import { Markdown } from "./Markdown";

const EXAMPLE_QUESTIONS = [
  "What's the reply limit on DoorDash?",
  "Summarize this month's negative reviews",
  "Which reviews still need a reply?",
];

export const QUESTION_INPUT_ID = "assistant-question";

const REVIEW_TOOLS = new Set(["list_reviews", "get_review"]);

function activityLabel(tool: string | null): string {
  if (!tool) return "Thinking…";
  return REVIEW_TOOLS.has(tool) ? "Reading your reviews…" : "Checking the documentation…";
}

function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="ml-10 self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm whitespace-pre-wrap text-primary-foreground">
        {message.text}
      </div>
    );
  }
  return (
    <div
      className={cn(
        "mr-6 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm",
        message.error ? "bg-destructive-soft text-destructive" : "bg-muted",
      )}
    >
      {message.error ? message.text : <Markdown>{message.text}</Markdown>}
    </div>
  );
}

function Welcome({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-5 py-6">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-primary-soft">
          <Sparkles aria-hidden className="size-5 text-primary" />
        </div>
        <p className="font-medium">Ask about your reviews</p>
        <p className="text-sm text-muted-foreground">
          It reads your reviews and the platform&apos;s documentation. It never posts replies.
        </p>
      </div>
      <div className="space-y-2">
        {EXAMPLE_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => onAsk(question)}
            className="flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <BookOpen aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AssistantChat({ chat }: { chat: ReturnType<typeof useAssistantChat> }) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [chat.messages, chat.busy]);

  const send = () => {
    if (!draft.trim() || chat.busy) return;
    void chat.ask(draft);
    setDraft("");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };

  const sendOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4">
        {chat.messages.length === 0 && <Welcome onAsk={chat.ask} />}
        {chat.messages.map((message, index) => (
          <MessageBubble key={index} message={message} />
        ))}
        {chat.busy && (
          <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
            <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
            {activityLabel(chat.activity)}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="border-t p-3">
        <div className="flex items-end gap-2 rounded-xl border bg-background p-1.5 focus-within:ring-3 focus-within:ring-ring/50">
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={sendOnEnter}
            id={QUESTION_INPUT_ID}
            rows={1}
            placeholder="Ask about your reviews"
            aria-label="Question"
            className="max-h-32 min-h-8 resize-none border-0 bg-transparent px-2 py-1.5 shadow-none focus-visible:ring-0 dark:bg-transparent"
          />
          <Button type="submit" size="icon-sm" aria-label="Send" disabled={chat.busy || !draft.trim()}>
            <ArrowUp />
          </Button>
        </div>
      </form>
    </div>
  );
}
