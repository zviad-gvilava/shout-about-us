import { describe, expect, it } from "vitest";
import { makeReply, makeReview } from "../../../test/fixtures/reviews";
import { formatDate, formatRelative, initials, matchesFilter, needsReply } from "./format";

describe("formatDate", () => {
  it("formats an ISO date for display", () => {
    expect(formatDate("2026-12-08T14:16:49Z")).toBe("Dec 8, 2026");
  });

  it("returns an empty string for missing or invalid dates", () => {
    expect(formatDate(null)).toBe("");
    expect(formatDate("not a date")).toBe("");
  });
});

describe("needsReply and matchesFilter", () => {
  const open = makeReview();
  const replied = makeReview({ reply: makeReply() });
  const closed = makeReview({ rules: { canReply: false } });

  it("needs a reply only when there is none and the site allows one", () => {
    expect([open, replied, closed].map(needsReply)).toEqual([true, false, false]);
  });

  it("filters by reply state", () => {
    const all = [open, replied, closed];
    expect(all.filter((review) => matchesFilter(review, "all"))).toEqual(all);
    expect(all.filter((review) => matchesFilter(review, "needs_reply"))).toEqual([open]);
    expect(all.filter((review) => matchesFilter(review, "replied"))).toEqual([replied]);
  });
});

describe("formatRelative", () => {
  const now = new Date("2026-12-08T12:00:00Z");

  it.each([
    ["2026-12-08T11:59:30Z", "Just now"],
    ["2026-12-08T11:15:00Z", "45m ago"],
    ["2026-12-08T09:00:00Z", "3h ago"],
    ["2026-12-05T12:00:00Z", "3d ago"],
    ["2026-11-26T12:00:00Z", "Nov 26"],
    ["2025-11-26T12:00:00Z", "Nov 26, 2025"],
  ])("shows %s as %s", (value, expected) => {
    expect(formatRelative(value, now)).toBe(expected);
  });

  it("returns an empty string for missing or invalid dates", () => {
    expect(formatRelative(null, now)).toBe("");
    expect(formatRelative("nope", now)).toBe("");
  });
});

describe("initials", () => {
  it("takes the first letter of up to two words", () => {
    expect(initials("Ivy M.")).toBe("IM");
    expect(initials("  maria  del carmen ")).toBe("MD");
    expect(initials("Anonymous")).toBe("A");
    expect(initials("")).toBe("?");
  });
});
