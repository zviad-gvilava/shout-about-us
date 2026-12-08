"use client";

import { useEffect } from "react";
import { reviewsApi } from "@/lib/client/api";
import type { Review } from "@/lib/reviews/types";

const POLL_INTERVAL_MS = 3000;
const MAX_ATTEMPTS = 20;

export function usePendingReplyPoll(review: Review, onUpdate: (review: Review) => void) {
  const isPending = review.reply?.state === "pending";

  useEffect(() => {
    if (!isPending) return;
    let attempts = 0;
    const timer = setInterval(async () => {
      attempts += 1;
      if (attempts > MAX_ATTEMPTS) return clearInterval(timer);
      const result = await reviewsApi.get(review.id);
      if (result.ok && result.data.reply?.state !== "pending") onUpdate(result.data);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isPending, review.id, onUpdate]);
}
