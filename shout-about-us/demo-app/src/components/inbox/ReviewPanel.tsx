"use client";

import { Clock } from "lucide-react";
import { useCallback } from "react";
import { toast } from "sonner";
import { ReplyStatusBadge } from "@/components/review/ReplyStatusBadge";
import { ReviewerAvatar } from "@/components/review/ReviewerAvatar";
import { SiteBadge } from "@/components/review/SiteBadge";
import { StarRating } from "@/components/review/StarRating";
import { StatusNotice } from "@/components/review/StatusNotice";
import { TONES } from "@/components/review/tones";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePendingReplyPoll } from "@/hooks/usePendingReplyPoll";
import { formatDate, needsReply } from "@/lib/reviews/format";
import { postFailureMessage } from "@/lib/reviews/messages";
import { daysLeftToReply, replyBlockedReason } from "@/lib/reviews/reply-rules";
import type { Reply, Review } from "@/lib/reviews/types";
import { cn } from "@/lib/utils";
import { ReplyComposer } from "./ReplyComposer";

const URGENT_DAYS = 3;

function ReplyWindowBadge({ review }: { review: Review }) {
  const daysLeft = daysLeftToReply(review);
  if (daysLeft === null || !needsReply(review)) return null;
  return (
    <Badge className={cn("border-transparent", daysLeft <= URGENT_DAYS ? TONES.warning : TONES.neutral)}>
      <Clock aria-hidden />
      {daysLeft === 1 ? "1 day" : `${daysLeft} days`} left to reply
    </Badge>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <ReviewerAvatar name={review.reviewer} className="size-11" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold">{review.reviewer}</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <SiteBadge site={review.site} />
                <StarRating rating={review.rating} />
                <time dateTime={review.date ?? undefined}>{formatDate(review.date)}</time>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <ReplyWindowBadge review={review} />
            <ReplyStatusBadge review={review} />
          </div>
        </div>
        <blockquote className={cn("border-l-2 pl-4 text-sm leading-relaxed", !review.text && "text-muted-foreground italic")}>
          {review.text || "The customer left a rating without a comment."}
        </blockquote>
      </CardContent>
    </Card>
  );
}

function PostedReply({ reply }: { reply: Reply }) {
  return (
    <Card className="bg-muted/40">
      <CardHeader>
        <CardTitle className="text-sm">Reply on the review site</CardTitle>
        {reply.date && <p className="text-xs text-muted-foreground">{formatDate(reply.date)}</p>}
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{reply.text}</p>
        {reply.state === "pending" && (
          <StatusNotice tone="info">The review site is publishing this reply. It usually takes a few seconds.</StatusNotice>
        )}
        {reply.state === "failed" && <StatusNotice tone="danger">{postFailureMessage(reply.failureCode)}</StatusNotice>}
      </CardContent>
    </Card>
  );
}

export function ReviewPanel({ review, onChange }: { review: Review; onChange: (review: Review) => void }) {
  const handlePolled = useCallback(
    (updated: Review) => {
      if (updated.reply?.state === "posted") toast.success(`Reply is live on ${updated.site.name}`);
      if (updated.reply?.state === "failed") toast.error(postFailureMessage(updated.reply.failureCode));
      onChange(updated);
    },
    [onChange],
  );
  usePendingReplyPoll(review, handlePolled);
  const blocked = replyBlockedReason(review);
  const isPending = review.reply?.state === "pending";

  return (
    <article className="space-y-4">
      <ReviewCard review={review} />
      {review.reply && <PostedReply reply={review.reply} />}
      {blocked && !isPending && <StatusNotice tone="neutral">{blocked.message}</StatusNotice>}
      {!blocked && !isPending && (
        <ReplyComposer key={`${review.id}-${review.reply?.state ?? "new"}`} review={review} onPosted={onChange} />
      )}
    </article>
  );
}
