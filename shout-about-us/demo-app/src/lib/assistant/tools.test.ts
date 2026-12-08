import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeReply, makeReview } from "../../../test/fixtures/reviews";
import { VendorError } from "@/lib/vendor/errors";
import { runCustomTool } from "./tools";

const vendor = vi.hoisted(() => ({ listReviews: vi.fn(), getReview: vi.fn() }));
vi.mock("@/lib/vendor/reviews", () => vendor);

beforeEach(() => Object.values(vendor).forEach((mock) => mock.mockReset()));

describe("runCustomTool", () => {
  it("lists reviews as compact summaries", async () => {
    const long = "x".repeat(1000);
    vendor.listReviews.mockResolvedValue({
      reviews: [makeReview({ id: 5, text: long, reply: makeReply({ text: "Thanks" }) })],
      page: 1,
      lastPage: 3,
    });

    const outcome = await runCustomTool("list_reviews", { page: 1 });
    const result = JSON.parse(outcome.text);

    expect(outcome.isError).toBe(false);
    expect(result).toMatchObject({ page: 1, last_page: 3 });
    expect(result.reviews[0]).toEqual({
      id: 5,
      site: "Google",
      reviewer: "Lauren P.",
      rating: 5,
      date: "2026-12-01T12:00:00Z",
      text: "x".repeat(400),
      reply: { state: "posted", text: "Thanks" },
      can_reply: true,
    });
  });

  it("defaults to the first page when the page is missing or invalid", async () => {
    vendor.listReviews.mockResolvedValue({ reviews: [], page: 1, lastPage: 1 });
    await runCustomTool("list_reviews", {});
    await runCustomTool("list_reviews", { page: -2 });
    expect(vendor.listReviews.mock.calls).toEqual([[1], [1]]);
  });

  it("returns one review with its full text and rules", async () => {
    vendor.getReview.mockResolvedValue(makeReview({ id: 9, text: "y".repeat(600), rules: { maxLength: 280 } }));
    const result = JSON.parse((await runCustomTool("get_review", { review_id: "9" })).text);
    expect(vendor.getReview).toHaveBeenCalledWith(9);
    expect(result.text).toHaveLength(600);
    expect(result.rules.maxLength).toBe(280);
  });

  it("returns a friendly error for a bad review id", async () => {
    await expect(runCustomTool("get_review", { review_id: "abc" })).resolves.toEqual({
      text: expect.stringMatching(/wasn't accepted/),
      isError: true,
    });
    expect(vendor.getReview).not.toHaveBeenCalled();
  });

  it("passes vendor failures on as friendly errors", async () => {
    vendor.getReview.mockRejectedValue(new VendorError("not_found", 404));
    await expect(runCustomTool("get_review", { review_id: 1 })).resolves.toEqual({
      text: expect.stringMatching(/couldn't find this review/),
      isError: true,
    });
  });

  it("refuses tools it doesn't know, including anything that would post", async () => {
    const outcome = await runCustomTool("post_reply", { review_id: 1, text: "hi" });
    expect(outcome.isError).toBe(true);
    expect(Object.values(vendor).every((mock) => mock.mock.calls.length === 0)).toBe(true);
  });

  it("never leaks raw error details", async () => {
    vendor.listReviews.mockRejectedValue(new Error("ECONNRESET 10.0.0.1"));
    const outcome = await runCustomTool("list_reviews", {});
    expect(outcome).toEqual({ text: expect.not.stringContaining("ECONNRESET"), isError: true });
  });
});
