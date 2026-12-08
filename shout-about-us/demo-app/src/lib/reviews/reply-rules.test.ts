import { describe, expect, it } from "vitest";
import { makeReply, makeReview, SITES } from "../../../test/fixtures/reviews";
import {
  aiDraftBlocker,
  byteLength,
  daysLeftToReply,
  isReplyFinal,
  replyBlockedReason,
  replyWindowEndsAt,
  validateReply,
} from "./reply-rules";

const NOW = new Date("2026-12-05T12:00:00Z");
const codes = (...args: Parameters<typeof validateReply>) => validateReply(...args).map((issue) => issue.code);

describe("byteLength", () => {
  it("counts UTF-8 bytes, not characters", () => {
    expect(byteLength("abc")).toBe(3);
    expect(byteLength("café")).toBe(5);
    expect(byteLength("👍")).toBe(4);
  });
});

describe("reply window", () => {
  const review = makeReview({ date: "2026-12-01T12:00:00Z", rules: { replyWindowDays: 7 } });

  it("ends the given number of days after the review", () => {
    expect(replyWindowEndsAt(review)?.toISOString()).toBe("2026-12-08T12:00:00.000Z");
  });

  it("counts whole days left, rounding up", () => {
    expect(daysLeftToReply(review, NOW)).toBe(3);
    expect(daysLeftToReply(review, new Date("2026-12-08T11:00:00Z"))).toBe(1);
  });

  it("never goes below zero", () => {
    expect(daysLeftToReply(review, new Date("2026-12-20T00:00:00Z"))).toBe(0);
  });

  it("has no end when the site sets no window or the review has no date", () => {
    expect(daysLeftToReply(makeReview(), NOW)).toBeNull();
    expect(replyWindowEndsAt(makeReview({ date: null, rules: { replyWindowDays: 7 } }))).toBeNull();
  });
});

describe("isReplyFinal", () => {
  it("is true for sites where a reply can't be changed", () => {
    expect(isReplyFinal(makeReview({ site: SITES.doordash }))).toBe(true);
    expect(isReplyFinal(makeReview({ site: SITES.google }))).toBe(false);
  });
});

describe("validateReply", () => {
  it("accepts a normal reply", () => {
    expect(codes(makeReview(), "Thank you, see you soon.", NOW)).toEqual([]);
  });

  it("asks for text when the reply is empty or only spaces", () => {
    expect(codes(makeReview(), "   ", NOW)).toEqual(["reply_empty"]);
  });

  it("checks the character limit on trimmed text", () => {
    const review = makeReview({ rules: { maxLength: 10 } });
    expect(codes(review, "  0123456789  ", NOW)).toEqual([]);
    expect(codes(review, "01234567890", NOW)).toEqual(["response_too_long"]);
  });

  it("checks the byte limit when the site has one", () => {
    const review = makeReview({ rules: { maxLength: 100, maxBytes: 6 } });
    expect(codes(review, "café!", NOW)).toEqual([]);
    expect(codes(review, "cafés!", NOW)).toEqual(["response_too_long"]);
  });

  it.each(["See https://harbor.test", "Visit www.harbortable", "Menu at harbortable.com", "harbor.co.uk"])(
    "rejects a link in %j",
    (text) => {
      expect(codes(makeReview(), text, NOW)).toContain("response_contains_link");
    },
  );

  it("does not treat ordinary punctuation as a link", () => {
    expect(codes(makeReview(), "Thanks. Come back soon.", NOW)).toEqual([]);
  });

  it("rejects emoji only on sites that block them", () => {
    expect(codes(makeReview({ rules: { blocksEmoji: true } }), "Thanks 🙏", NOW)).toEqual(["response_contains_emoji"]);
    expect(codes(makeReview(), "Thanks 🙏", NOW)).toEqual([]);
  });

  it("allows ©, ® and ™ on sites that block emoji", () => {
    expect(codes(makeReview({ rules: { blocksEmoji: true } }), "Harbor Table™ ©", NOW)).toEqual([]);
  });

  it("flags a reply identical to the posted one, ignoring case and spaces", () => {
    const review = makeReview({ reply: makeReply({ text: "Thanks for visiting!" }) });
    expect(codes(review, "  thanks for visiting!  ", NOW)).toEqual(["reply_unchanged"]);
  });

  it("reports several problems together", () => {
    const review = makeReview({ rules: { maxLength: 10, blocksEmoji: true } });
    expect(codes(review, "See harbor.com 🙂", NOW)).toEqual([
      "response_too_long",
      "response_contains_link",
      "response_contains_emoji",
    ]);
  });

  it("stops at the blocking reason when the site won't take a reply", () => {
    const review = makeReview({ rules: { canReply: false, blockReason: "reply_already_sent" } });
    expect(codes(review, "harbor.com", NOW)).toEqual(["reply_already_sent"]);
  });

  it("uses a generic reason when the site gives none", () => {
    expect(codes(makeReview({ rules: { canReply: false } }), "Hi", NOW)).toEqual(["reply_rejected"]);
  });

  it("blocks replies once the window has closed", () => {
    const review = makeReview({ date: "2026-11-01T00:00:00Z", rules: { replyWindowDays: 7 } });
    expect(codes(review, "Thanks", NOW)).toEqual(["reply_window_closed"]);
  });
});

describe("replyBlockedReason", () => {
  it("is null when a reply is possible", () => {
    expect(replyBlockedReason(makeReview(), NOW)).toBeNull();
  });

  it("returns a plain-language message when blocked", () => {
    const reason = replyBlockedReason(makeReview({ rules: { canReply: false, blockReason: "reply_window_closed" } }), NOW);
    expect(reason).toEqual({ code: "reply_window_closed", message: expect.stringMatching(/no longer accepts/) });
  });
});

describe("aiDraftBlocker", () => {
  it("is null for a written review on a site with AI drafts", () => {
    expect(aiDraftBlocker(makeReview())).toBeNull();
  });

  it("blocks sites without AI drafts", () => {
    expect(aiDraftBlocker(makeReview({ rules: { aiAvailable: false } }))).toBe("ai_unavailable");
  });

  it("blocks reviews with only a star rating", () => {
    expect(aiDraftBlocker(makeReview({ text: "  " }))).toBe("ai_no_text");
  });
});
