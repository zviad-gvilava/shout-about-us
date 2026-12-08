import { errorMessage } from "./messages";
import type { AppError, Review } from "./types";

const LINK_PATTERN =
  /(https?:\/\/|www\.|\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|fr|info|biz|co\.uk|com\.au)\b)/;
const EMOJI_PATTERN = /(?![©®™])\p{Extended_Pictographic}/u;
const DAY_MS = 24 * 60 * 60 * 1000;

const encoder = new TextEncoder();

export function byteLength(text: string): number {
  return encoder.encode(text).length;
}

export function replyWindowEndsAt(review: Review): Date | null {
  const { replyWindowDays } = review.rules;
  if (replyWindowDays === null || !review.date) return null;
  return new Date(new Date(review.date).getTime() + replyWindowDays * DAY_MS);
}

export function daysLeftToReply(review: Review, now = new Date()): number | null {
  const endsAt = replyWindowEndsAt(review);
  if (!endsAt) return null;
  return Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / DAY_MS));
}

// Sites whose replies can't be edited once sent, from the vendor's "Reply rules by review site" table.
const FINAL_REPLY_SITE_IDS = new Set([8, 10, 14, 16, 17, 18, 19, 46, 64, 71, 84, 85, 86, 87, 109]);

export function isReplyFinal(review: Review): boolean {
  return FINAL_REPLY_SITE_IDS.has(review.site.id);
}

function issue(code: string): AppError {
  return { code, message: errorMessage(code) };
}

function blockingIssue(review: Review, now: Date): AppError | null {
  if (!review.rules.canReply) return issue(review.rules.blockReason ?? "reply_rejected");
  if (daysLeftToReply(review, now) === 0) return issue("reply_window_closed");
  return null;
}

export function validateReply(review: Review, draft: string, now = new Date()): AppError[] {
  const blocked = blockingIssue(review, now);
  if (blocked) return [blocked];

  const text = draft.trim();
  if (!text) return [issue("reply_empty")];

  const { maxLength, maxBytes, blocksEmoji } = review.rules;
  const issues: AppError[] = [];
  if (text.length > maxLength || (maxBytes !== null && byteLength(text) > maxBytes)) {
    issues.push(issue("response_too_long"));
  }
  if (LINK_PATTERN.test(text)) issues.push(issue("response_contains_link"));
  if (blocksEmoji && EMOJI_PATTERN.test(text)) issues.push(issue("response_contains_emoji"));
  if (review.reply && review.reply.text.trim().toLowerCase() === text.toLowerCase()) {
    issues.push(issue("reply_unchanged"));
  }
  return issues;
}

export function replyBlockedReason(review: Review, now = new Date()): AppError | null {
  return blockingIssue(review, now);
}

export type AiDraftBlocker = "ai_unavailable" | "ai_no_text";

export function aiDraftBlocker(review: Review): AiDraftBlocker | null {
  if (!review.rules.aiAvailable) return "ai_unavailable";
  if (!review.text.trim()) return "ai_no_text";
  return null;
}
