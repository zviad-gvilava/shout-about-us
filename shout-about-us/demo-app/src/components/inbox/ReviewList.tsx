import { Inbox, LoaderCircle } from "lucide-react";
import { StatusNotice } from "@/components/review/StatusNotice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { useReviewInbox } from "@/hooks/useReviewInbox";
import { ReviewListItem } from "./ReviewListItem";

const SKELETON_ROWS = 6;

function ListSkeleton() {
  return (
    <div aria-label="Loading reviews" className="space-y-1 p-2">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <div key={index} className="flex gap-3 p-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted">
        <Inbox aria-hidden className="size-5 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium">You&apos;re all caught up</p>
      <p className="text-xs text-muted-foreground">No reviews match this filter.</p>
    </div>
  );
}

export function ReviewList({ inbox }: { inbox: ReturnType<typeof useReviewInbox> }) {
  if (inbox.initialLoad) return <ListSkeleton />;

  return (
    <div className="space-y-2 p-2">
      {inbox.error && (
        <StatusNotice tone="danger" className="m-1">
          <p>{inbox.error.message}</p>
          <Button variant="link" size="sm" className="h-auto p-0 text-destructive" onClick={inbox.reload}>
            Try again
          </Button>
        </StatusNotice>
      )}
      {!inbox.error && inbox.reviews.length === 0 && <EmptyState />}
      <ul className="space-y-1">
        {inbox.reviews.map((review) => (
          <li key={review.id}>
            <ReviewListItem review={review} selected={review.id === inbox.selected?.id} onSelect={inbox.select} />
          </li>
        ))}
      </ul>
      {inbox.hasMore && (
        <Button variant="ghost" className="w-full" onClick={inbox.loadMore} disabled={inbox.loading}>
          {inbox.loading && <LoaderCircle className="animate-spin" />}
          Load more
        </Button>
      )}
    </div>
  );
}
