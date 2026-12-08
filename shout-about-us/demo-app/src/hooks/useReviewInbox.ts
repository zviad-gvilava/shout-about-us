"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { reviewsApi } from "@/lib/client/api";
import { matchesFilter, REVIEW_FILTERS, type ReviewFilter } from "@/lib/reviews/format";
import type { AppError, Review } from "@/lib/reviews/types";

export function useReviewInbox() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [page, setPage] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const loadPage = useCallback(async (next: number) => {
    setLoading(true);
    setError(null);
    const result = await reviewsApi.list(next);
    setLoading(false);
    if (!result.ok) return setError(result.error);
    setReviews((current) => (next === 1 ? result.data.reviews : [...current, ...result.data.reviews]));
    setPage(result.data.page);
    setLastPage(result.data.lastPage);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch from an external API
    void loadPage(1);
  }, [loadPage]);

  const replaceReview = useCallback((updated: Review) => {
    setReviews((current) => current.map((review) => (review.id === updated.id ? updated : review)));
  }, []);

  const visible = useMemo(() => reviews.filter((review) => matchesFilter(review, filter)), [reviews, filter]);
  const counts = useMemo(
    () =>
      Object.fromEntries(
        REVIEW_FILTERS.map((name) => [name, reviews.filter((review) => matchesFilter(review, name)).length]),
      ) as Record<ReviewFilter, number>,
    [reviews],
  );
  const selected = reviews.find((review) => review.id === selectedId) ?? null;

  return {
    reviews: visible,
    selected,
    counts,
    filter,
    loading,
    initialLoad: loading && reviews.length === 0,
    error,
    hasMore: page < lastPage,
    setFilter,
    select: setSelectedId,
    loadMore: () => loadPage(page + 1),
    reload: () => loadPage(1),
    replaceReview,
  };
}
