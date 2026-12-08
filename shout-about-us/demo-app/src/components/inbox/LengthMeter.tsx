import { CircleCheck } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { byteLength } from "@/lib/reviews/reply-rules";
import type { Review } from "@/lib/reviews/types";
import { cn } from "@/lib/utils";

interface LengthMeterProps {
  text: string;
  review: Review;
  passesRules: boolean;
}

/** How much of the site's length limit the reply uses, by characters and, where the site counts them, bytes. */
export function LengthMeter({ text, review, passesRules }: LengthMeterProps) {
  const { maxLength, maxBytes } = review.rules;
  const trimmed = text.trim();
  const bytes = byteLength(trimmed);
  const usage = Math.max(trimmed.length / maxLength, maxBytes ? bytes / maxBytes : 0);
  const over = usage > 1;

  return (
    <div className="space-y-1.5">
      <Progress
        value={Math.min(usage, 1) * 100}
        aria-label="Reply length"
        className={cn("h-1", over && "[&>[data-slot=progress-indicator]]:bg-destructive")}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={cn("tabular-nums", over ? "font-medium text-destructive" : "text-muted-foreground")}>
          {trimmed.length} / {maxLength} characters
          {maxBytes !== null && ` · ${bytes} / ${maxBytes} bytes`}
        </span>
        {passesRules && trimmed && (
          <span className="inline-flex items-center gap-1 text-success">
            <CircleCheck aria-hidden className="size-3.5" />
            Meets {review.site.name} rules
          </span>
        )}
      </div>
    </div>
  );
}
