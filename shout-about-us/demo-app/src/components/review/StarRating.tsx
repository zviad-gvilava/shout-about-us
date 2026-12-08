import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_STARS = 5;

export function StarRating({ rating, className }: { rating: number | null; className?: string }) {
  if (rating === null) return <span className="text-xs text-muted-foreground">No rating</span>;
  const filled = Math.round(rating);
  return (
    <span role="img" aria-label={`${rating} out of ${MAX_STARS} stars`} className={cn("inline-flex gap-0.5", className)}>
      {Array.from({ length: MAX_STARS }, (_, index) => (
        <Star
          key={index}
          aria-hidden
          className={cn("size-3.5", index < filled ? "fill-rating text-rating" : "fill-muted text-muted")}
        />
      ))}
    </span>
  );
}
