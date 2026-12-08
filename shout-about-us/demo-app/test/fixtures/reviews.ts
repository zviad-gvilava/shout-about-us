import type { Reply, ReplyRules, Review } from "../../src/lib/reviews/types";

export const SITES = {
  google: { id: 1, name: "Google", color: "#4285f4", logo: null },
  doordash: { id: 84, name: "DoorDash", color: "#eb1700", logo: null },
} satisfies Record<string, Review["site"]>;

export function makeRules(overrides: Partial<ReplyRules> = {}): ReplyRules {
  return {
    maxLength: 4096,
    maxBytes: null,
    aiAvailable: true,
    blocksEmoji: false,
    replyWindowDays: null,
    canReply: true,
    canDelete: true,
    blockReason: null,
    ...overrides,
  };
}

export function makeReply(overrides: Partial<Reply> = {}): Reply {
  return { text: "Thanks for visiting!", state: "posted", failureCode: null, date: "2026-12-02T10:00:00Z", ...overrides };
}

export function makeReview(overrides: Partial<Omit<Review, "rules">> & { rules?: Partial<ReplyRules> } = {}): Review {
  const { rules, ...rest } = overrides;
  return {
    id: 1001,
    site: SITES.google,
    reviewer: "Lauren P.",
    rating: 5,
    text: "Great value, great vibe, great food.",
    date: "2026-12-01T12:00:00Z",
    reply: null,
    ...rest,
    rules: makeRules(rules),
  };
}
