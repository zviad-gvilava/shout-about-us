import { beforeEach, describe, expect, it, vi } from "vitest";
import { draftReply, getReview, listReviews, postReply } from "./reviews";

const vendorRequest = vi.hoisted(() => vi.fn());
vi.mock("./http", () => ({ vendorRequest }));

beforeEach(() => vendorRequest.mockReset());

describe("vendor review calls", () => {
  it("lists a page of reviews for the configured location", async () => {
    vendorRequest.mockResolvedValue({ data: [{ id: 1 }], meta: { current_page: 3, last_page: 5 } });

    const page = await listReviews(3);

    expect(vendorRequest).toHaveBeenCalledWith("POST", "/partner/report/review-response/feed", {
      body: { store_id: 920001, limit: 25, page: 3, sort_by: "desc" },
    });
    expect(page).toMatchObject({ page: 3, lastPage: 5, reviews: [{ id: 1 }] });
  });

  it("reads one review from a doubly wrapped body", async () => {
    vendorRequest.mockResolvedValue({ data: { data: { id: 42 } } });
    await expect(getReview(42)).resolves.toMatchObject({ id: 42 });
    expect(vendorRequest.mock.calls[0][2]).toEqual({ query: { review_id: 42 }, unprocessableCode: "not_found" });
  });

  it("reports a missing review as not found", async () => {
    vendorRequest.mockResolvedValue({ data: null });
    await expect(getReview(42)).rejects.toMatchObject({ code: "not_found" });
  });

  it("returns the AI draft and its id", async () => {
    vendorRequest.mockResolvedValue({ data: { ai_review_response_id: 77, response_text: "  Thank you!  " } });
    await expect(draftReply(5, "grateful")).resolves.toEqual({ id: 77, text: "Thank you!" });
    expect(vendorRequest.mock.calls[0][2]).toMatchObject({
      body: { review_id: 5, tone: "grateful" },
      unprocessableCode: "ai_unavailable",
    });
  });

  it("treats an empty AI draft as unavailable", async () => {
    vendorRequest.mockResolvedValue({ data: { response_text: "" } });
    await expect(draftReply(5, "neutral")).rejects.toMatchObject({ code: "ai_unavailable" });
  });

  it("sends the AI draft id with the reply only when there is one", async () => {
    vendorRequest.mockResolvedValue({});
    await postReply(5, "Hi", 77);
    await postReply(5, "Hi", null);
    expect(vendorRequest.mock.calls.map((call) => call[2].body)).toEqual([
      { review_id: 5, response: "Hi", ai_response_id: 77 },
      { review_id: 5, response: "Hi" },
    ]);
  });
});
