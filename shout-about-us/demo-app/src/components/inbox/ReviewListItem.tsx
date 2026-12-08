import { ReplyStatusBadge } from "@/components/review/ReplyStatusBadge";
import { ReviewerAvatar } from "@/components/review/ReviewerAvatar";
import { SiteBadge } from "@/components/review/SiteBadge";
import { StarRating } from "@/components/review/StarRating";
import { formatRelative } from "@/lib/reviews/format";
import type { Review } from "@/lib/reviews/types";
import { cn } from "@/lib/utils";

interface ReviewListItemProps {
  review: Review;
  selected: boolean;
  onSelect: (id: number) => void;
}

export function ReviewListItem({ review, selected, onSelect }: ReviewListItemProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(review.id)}
      aria-current={selected}
      className={cn(
        "group w-full rounded-xl border p-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected ? "border-primary/40 bg-primary-soft" : "border-transparent hover:bg-muted/60",
      )}
    >
      <div className="flex items-start gap-3">
        <ReviewerAvatar name={review.reviewer} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm font-medium">{review.reviewer}</span>
            <time dateTime={review.date ?? undefined} className="shrink-0 text-xs text-muted-foreground">
              {formatRelative(review.date)}
            </time>
          </div>
          <div className="flex items-center gap-2">
            <SiteBadge site={review.site} />
            <StarRating rating={review.rating} />
          </div>
          <p className={cn("line-clamp-2 text-xs text-muted-foreground", !review.text && "italic")}>
            {review.text || "Rating only, no comment"}
          </p>
          <div className="flex justify-end">
            <ReplyStatusBadge review={review} />
          </div>
        </div>
      </div>
    </button>
  );
}
