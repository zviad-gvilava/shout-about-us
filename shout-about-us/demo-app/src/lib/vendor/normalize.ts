import "server-only";
import type { Reply, ReplyBlockReason, ReplyRules, Review, ReviewPage } from "@/lib/reviews/types";
import {
  asArray,
  asBoolean,
  asNumber,
  asOptionalString,
  asRecord,
  asString,
  type JsonRecord,
} from "./parse";

const DEFAULT_MAX_LENGTH = 1000;
const DEFAULT_SITE_COLOR = "#64748b";
const PENDING_STATES = new Set(["pending", "queued", "processing", "in_progress"]);
const POSTED_STATES = new Set(["complete", "completed", "posted", "success"]);
const BLOCK_REASONS = new Set<ReplyBlockReason>(["reply_window_closed", "reply_already_sent", "reply_rejected"]);

function toBlockReason(value: unknown): ReplyBlockReason | null {
  const reason = asOptionalString(value);
  if (!reason) return null;
  return BLOCK_REASONS.has(reason as ReplyBlockReason) ? (reason as ReplyBlockReason) : "unknown";
}

function toRules(raw: JsonRecord): ReplyRules {
  return {
    maxLength: asNumber(raw.max_length) ?? DEFAULT_MAX_LENGTH,
    maxBytes: asNumber(raw.max_bytes),
    aiAvailable: asBoolean(raw.ai_available, true),
    blocksEmoji: asBoolean(raw.blocks_emoji, false),
    replyWindowDays: asNumber(raw.reply_window_days),
    canReply: asBoolean(raw.can_reply, true),
    canDelete: asBoolean(raw.can_delete, true),
    blockReason: toBlockReason(raw.block_reason),
  };
}

function toReply(raw: unknown): Reply | null {
  const response = asRecord(raw);
  const text = asString(response.public_contents);
  if (!text || response.deleted) return null;

  const status = asString(response.status).toLowerCase();
  const posted = POSTED_STATES.has(status);
  const pending = PENDING_STATES.has(status);
  return {
    text,
    state: posted ? "posted" : pending ? "pending" : "failed",
    failureCode: posted || pending ? null : status || null,
    date: asOptionalString(response.response_date),
  };
}

export function toReview(raw: unknown): Review | null {
  const item = asRecord(raw);
  const id = asNumber(item.id);
  if (id === null) return null;

  const review = asRecord(item.review);
  const site = asRecord(item.reviewsite);
  const capabilities = asRecord(item.response_capabilities);
  const rules = toRules(asRecord(item.reply_rules));

  return {
    id,
    site: {
      id: asNumber(site.id) ?? 0,
      name: asString(site.name, "Review site"),
      color: asString(site.review_site_color, DEFAULT_SITE_COLOR),
      logo: asOptionalString(site.review_site_logo),
    },
    reviewer: asString(review.reviewer, "Anonymous"),
    rating: asNumber(review.rating),
    text: asString(review.message).trim(),
    date: asOptionalString(review.review_date) ?? asOptionalString(item.created_at),
    reply: toReply(item.response),
    rules: { ...rules, aiAvailable: rules.aiAvailable && asBoolean(capabilities.ai, true) },
  };
}

export function toReviewPage(body: unknown): ReviewPage {
  const record = asRecord(body);
  const meta = asRecord(record.meta);
  return {
    reviews: asArray(record.data).map(toReview).filter((review): review is Review => review !== null),
    page: asNumber(meta.current_page) ?? 1,
    lastPage: asNumber(meta.last_page) ?? 1,
  };
}
