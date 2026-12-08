import type { Review } from "./types";

const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

export function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}

const shortDateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

/** "Just now", "5m ago", "3h ago", "2d ago", then "Nov 26" this year or "Nov 26, 2025" before. */
export function formatRelative(value: string | null, now = new Date()): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const elapsed = now.getTime() - date.getTime();
  if (elapsed < MINUTE_MS) return "Just now";
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}m ago`;
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h ago`;
  if (elapsed < WEEK_MS) return `${Math.floor(elapsed / DAY_MS)}d ago`;
  return date.getFullYear() === now.getFullYear() ? shortDateFormatter.format(date) : dateFormatter.format(date);
}

export function initials(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase());
  return letters.join("") || "?";
}

export const REVIEW_FILTERS = ["all", "needs_reply", "replied"] as const;
export type ReviewFilter = (typeof REVIEW_FILTERS)[number];

export function needsReply(review: Review): boolean {
  return !review.reply && review.rules.canReply;
}

export function matchesFilter(review: Review, filter: ReviewFilter): boolean {
  if (filter === "needs_reply") return needsReply(review);
  if (filter === "replied") return review.reply !== null;
  return true;
}
