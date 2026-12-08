"use client";

import { SquarePen, Sparkles } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAssistantChat } from "@/hooks/useAssistantChat";
import { AssistantChat, QUESTION_INPUT_ID } from "./AssistantChat";

/** The header button and side sheet. The chat lives here so it survives closing the sheet. */
export function AssistantLauncher() {
  const [open, setOpen] = useState(false);
  const chat = useAssistantChat();

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Sparkles className="text-primary" />
        <span className="hidden sm:inline">Ask the assistant</span>
        <span className="sr-only sm:hidden">Ask the assistant</span>
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          className="w-full gap-0 p-0 sm:max-w-md"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document.getElementById(QUESTION_INPUT_ID)?.focus();
          }}
        >
          <SheetHeader className="flex-row items-center gap-2 border-b pr-12">
            <Sparkles aria-hidden className="size-4 text-primary" />
            <SheetTitle>Assistant</SheetTitle>
            <Badge variant="secondary">Read-only</Badge>
            <SheetDescription className="sr-only">Ask questions about your reviews and the review platform.</SheetDescription>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="ml-auto"
                  aria-label="New chat"
                  onClick={chat.reset}
                  disabled={chat.busy}
                >
                  <SquarePen />
                </Button>
              </TooltipTrigger>
              <TooltipContent>New chat</TooltipContent>
            </Tooltip>
          </SheetHeader>
          <AssistantChat chat={chat} />
        </SheetContent>
      </Sheet>
    </>
  );
}
