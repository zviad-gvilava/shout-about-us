import { describe, expect, it } from "vitest";
import { toReview, toReviewPage } from "./normalize";

function rawReview(overrides: Record<string, unknown> = {}) {
  return {
    id: 9300198,
    created_at: "2026-12-08T14:16:49Z",
    review: { reviewer: "Ivy M.", rating: 5, message: "  Loved it.  ", review_date: "2026-12-08T14:00:00Z" },
    reviewsite: { id: 84, name: "DoorDash", review_site_color: "#eb1700", review_site_logo: "https://cdn.test/dd.png" },
    response: null,
    reply_rules: {
      max_length: 280,
      max_bytes: null,
      ai_available: true,
      blocks_emoji: false,
      reply_window_days: 7,
      can_reply: true,
      can_delete: false,
      block_reason: null,
    },
    response_capabilities: { ai: true },
    ...overrides,
  };
}

const response = (fields: Record<string, unknown>) => ({
  public_contents: "Thanks Ivy!",
  status: "complete",
  deleted: false,
  response_date: "2026-12-08T15:00:00Z",
  ...fields,
});

describe("toReview", () => {
  it("maps a vendor review to the app's shape", () => {
    expect(toReview(rawReview())).toEqual({
      id: 9300198,
      site: { id: 84, name: "DoorDash", color: "#eb1700", logo: "https://cdn.test/dd.png" },
      reviewer: "Ivy M.",
      rating: 5,
      text: "Loved it.",
      date: "2026-12-08T14:00:00Z",
      reply: null,
      rules: {
        maxLength: 280,
        maxBytes: null,
        aiAvailable: true,
        blocksEmoji: false,
        replyWindowDays: 7,
        canReply: true,
        canDelete: false,
        blockReason: null,
      },
    });
  });

  it("returns null when the item has no id", () => {
    expect(toReview({ review: {} })).toBeNull();
    expect(toReview(null)).toBeNull();
  });

  it("fills safe defaults when fields are missing or null", () => {
    const review = toReview({ id: "12", review: { rating: null, message: null }, reviewsite: null, reply_rules: null });
    expect(review).toMatchObject({
      id: 12,
      reviewer: "Anonymous",
      rating: null,
      text: "",
      date: null,
      site: { id: 0, name: "Review site", color: "#64748b", logo: null },
      rules: { maxLength: 1000, canReply: true, aiAvailable: true, blockReason: null },
    });
  });

  it("falls back to the created date when the review date is missing", () => {
    const review = toReview(rawReview({ review: { reviewer: "A" } }));
    expect(review?.date).toBe("2026-12-08T14:16:49Z");
  });

  it.each([
    ["complete", "posted", null],
    ["Completed", "posted", null],
    ["pending", "pending", null],
    ["queued", "pending", null],
    ["comments_disabled", "failed", "comments_disabled"],
    ["", "failed", null],
  ])("maps reply status %j to %s", (status, state, failureCode) => {
    const review = toReview(rawReview({ response: response({ status }) }));
    expect(review?.reply).toMatchObject({ text: "Thanks Ivy!", state, failureCode });
  });

  it("treats deleted or empty replies as no reply", () => {
    expect(toReview(rawReview({ response: response({ deleted: true }) }))?.reply).toBeNull();
    expect(toReview(rawReview({ response: response({ public_contents: "" }) }))?.reply).toBeNull();
  });

  it("turns AI off when either the rules or the capabilities say so", () => {
    expect(toReview(rawReview({ response_capabilities: { ai: false } }))?.rules.aiAvailable).toBe(false);
    const rulesOff = rawReview({ reply_rules: { ...rawReview().reply_rules, ai_available: false } });
    expect(toReview(rulesOff)?.rules.aiAvailable).toBe(false);
  });

  it("keeps known block reasons and marks others as unknown", () => {
    const withReason = (block_reason: string) =>
      toReview(rawReview({ reply_rules: { ...rawReview().reply_rules, can_reply: false, block_reason } }))?.rules
        .blockReason;
    expect(withReason("reply_already_sent")).toBe("reply_already_sent");
    expect(withReason("something_new")).toBe("unknown");
  });
});

describe("toReviewPage", () => {
  it("reads the reviews and paging info, skipping broken items", () => {
    const page = toReviewPage({ data: [rawReview(), { no: "id" }], meta: { current_page: 2, last_page: 12 } });
    expect(page.reviews.map((review) => review.id)).toEqual([9300198]);
    expect(page).toMatchObject({ page: 2, lastPage: 12 });
  });

  it("defaults to a single empty page", () => {
    expect(toReviewPage(null)).toEqual({ reviews: [], page: 1, lastPage: 1 });
  });
});
