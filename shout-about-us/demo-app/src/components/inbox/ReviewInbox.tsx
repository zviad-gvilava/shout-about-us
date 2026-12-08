"use client";

import { ArrowLeft, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useReviewInbox } from "@/hooks/useReviewInbox";
import { cn } from "@/lib/utils";
import { FilterTabs } from "./FilterTabs";
import { ReviewList } from "./ReviewList";
import { ReviewPanel } from "./ReviewPanel";

function NoSelection() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft">
        <MessageSquareText aria-hidden className="size-6 text-primary" />
      </div>
      <div className="space-y-1">
        <p className="font-medium">Select a review</p>
        <p className="text-sm text-muted-foreground">Pick a review from the list to read it and reply.</p>
      </div>
    </div>
  );
}

export function ReviewInbox() {
  const inbox = useReviewInbox();
  const { selected } = inbox;

  return (
    <div className="flex min-h-0 flex-1">
      <aside
        aria-label="Reviews"
        className={cn(
          "flex w-full min-w-0 flex-col border-r bg-background md:w-[360px] md:shrink-0 lg:w-[400px]",
          selected && "hidden md:flex",
        )}
      >
        <div className="border-b p-3">
          <FilterTabs value={inbox.filter} counts={inbox.counts} onChange={inbox.setFilter} />
        </div>
        <ScrollArea className="min-h-0 flex-1">
          <ReviewList inbox={inbox} />
        </ScrollArea>
      </aside>

      <main className={cn("min-w-0 flex-1 overflow-y-auto", !selected && "hidden md:block")}>
        {selected ? (
          <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-8">
            <Button variant="ghost" size="sm" className="-ml-2 md:hidden" onClick={() => inbox.select(null)}>
              <ArrowLeft />
              All reviews
            </Button>
            <ReviewPanel key={selected.id} review={selected} onChange={inbox.replaceReview} />
          </div>
        ) : (
          <NoSelection />
        )}
      </main>
    </div>
  );
}
