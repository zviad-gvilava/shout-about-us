import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeReply, makeReview } from "../../../../test/fixtures/reviews";
import { jsonRequest, routeContext } from "../../../../test/helpers/route";
import { VendorError } from "@/lib/vendor/errors";
import { GET as getOne } from "./[id]/route";
import { POST as draft } from "./[id]/draft/route";
import { POST as reply } from "./[id]/reply/route";
import { GET as list } from "./route";

const vendor = vi.hoisted(() => ({
  listReviews: vi.fn(),
  getReview: vi.fn(),
  draftReply: vi.fn(),
  postReply: vi.fn(),
}));
vi.mock("@/lib/vendor/reviews", () => vendor);

beforeEach(() => Object.values(vendor).forEach((mock) => mock.mockReset()));

const post = (id: string, path: string, body: unknown) => jsonRequest(`/api/reviews/${id}/${path}`, body);

describe("GET /api/reviews", () => {
  it("returns the requested page", async () => {
    vendor.listReviews.mockResolvedValue({ reviews: [], page: 2, lastPage: 4 });
    const response = await list(jsonRequest("/api/reviews?page=2"));
    expect(vendor.listReviews).toHaveBeenCalledWith(2);
    expect(await response.json()).toEqual({ reviews: [], page: 2, lastPage: 4 });
  });

  it("defaults to page 1 and turns vendor errors into friendly ones", async () => {
    vendor.listReviews.mockRejectedValue(new VendorError("vendor_unavailable", 503));
    const response = await list(jsonRequest("/api/reviews?page=abc"));
    expect(vendor.listReviews).toHaveBeenCalledWith(1);
    expect(response.status).toBe(503);
    expect((await response.json()).error.message).toMatch(/isn't responding/);
  });

  it("hides unexpected errors behind a generic message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vendor.listReviews.mockRejectedValue(new Error("socket hang up at 10.0.0.1"));
    const response = await list(jsonRequest("/api/reviews"));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("socket");
  });
});

describe("GET /api/reviews/:id", () => {
  it("rejects ids that aren't positive numbers without calling the vendor", async () => {
    const response = await getOne(jsonRequest("/api/reviews/abc"), routeContext("abc"));
    expect(response.status).toBe(404);
    expect(vendor.getReview).not.toHaveBeenCalled();
  });

  it("returns the review", async () => {
    vendor.getReview.mockResolvedValue(makeReview({ id: 7 }));
    const response = await getOne(jsonRequest("/api/reviews/7"), routeContext("7"));
    expect((await response.json()).id).toBe(7);
  });
});

describe("POST /api/reviews/:id/draft", () => {
  it("rejects an unknown tone", async () => {
    const response = await draft(post("7", "draft", { tone: "sarcastic" }), routeContext("7"));
    expect(response.status).toBe(400);
    expect(vendor.draftReply).not.toHaveBeenCalled();
  });

  it("refuses when the site has no AI drafts", async () => {
    vendor.getReview.mockResolvedValue(makeReview({ rules: { aiAvailable: false } }));
    const response = await draft(post("7", "draft", { tone: "grateful" }), routeContext("7"));
    expect((await response.json()).error.code).toBe("ai_unavailable");
    expect(vendor.draftReply).not.toHaveBeenCalled();
  });

  it("refuses a review with no text without calling the vendor", async () => {
    vendor.getReview.mockResolvedValue(makeReview({ text: "" }));
    const response = await draft(post("7", "draft", { tone: "grateful" }), routeContext("7"));
    expect((await response.json()).error.code).toBe("ai_no_text");
    expect(vendor.draftReply).not.toHaveBeenCalled();
  });

  it("returns the draft", async () => {
    vendor.getReview.mockResolvedValue(makeReview());
    vendor.draftReply.mockResolvedValue({ id: 3, text: "Thank you!" });
    const response = await draft(post("7", "draft", { tone: "grateful" }), routeContext("7"));
    expect(vendor.draftReply).toHaveBeenCalledWith(7, "grateful");
    expect(await response.json()).toEqual({ id: 3, text: "Thank you!" });
  });
});

describe("POST /api/reviews/:id/reply", () => {
  it("posts a valid reply with the AI draft id and returns the refreshed review", async () => {
    const posted = makeReview({ id: 7, reply: makeReply({ state: "pending", text: "Thanks!" }) });
    vendor.getReview.mockResolvedValueOnce(makeReview({ id: 7 })).mockResolvedValueOnce(posted);

    const response = await reply(post("7", "reply", { text: "  Thanks!  ", aiDraftId: 3 }), routeContext("7"));

    expect(response.status).toBe(200);
    expect(vendor.postReply).toHaveBeenCalledWith(7, "Thanks!", 3);
    expect((await response.json()).reply.state).toBe("pending");
  });

  it("ignores an AI draft id that isn't a positive whole number", async () => {
    vendor.getReview.mockResolvedValue(makeReview());
    await reply(post("7", "reply", { text: "Thanks!", aiDraftId: "3; drop" }), routeContext("7"));
    expect(vendor.postReply).toHaveBeenCalledWith(7, "Thanks!", null);
  });

  it("checks the site's rules again on the server and posts nothing when they fail", async () => {
    vendor.getReview.mockResolvedValue(makeReview({ rules: { maxLength: 10 } }));

    const response = await reply(post("7", "reply", { text: "Visit harbortable.com today" }), routeContext("7"));

    expect(response.status).toBe(422);
    const body = await response.json();
    expect(body.issues.map((issue: { code: string }) => issue.code)).toEqual([
      "response_too_long",
      "response_contains_link",
    ]);
    expect(vendor.postReply).not.toHaveBeenCalled();
  });

  it("refuses a reply on a review that can't take one", async () => {
    vendor.getReview.mockResolvedValue(makeReview({ rules: { canReply: false, blockReason: "reply_already_sent" } }));
    const response = await reply(post("7", "reply", { text: "Hello again" }), routeContext("7"));
    expect((await response.json()).error.code).toBe("reply_already_sent");
    expect(vendor.postReply).not.toHaveBeenCalled();
  });

  it("requires text", async () => {
    const response = await reply(post("7", "reply", { aiDraftId: 1 }), routeContext("7"));
    expect((await response.json()).error.code).toBe("reply_empty");
  });

  it("blocks a second post for the same review while the first is in flight", async () => {
    let release!: () => void;
    vendor.getReview.mockResolvedValue(makeReview());
    vendor.postReply.mockReturnValueOnce(new Promise<void>((resolve) => (release = resolve)));

    const first = reply(post("7", "reply", { text: "Thanks!" }), routeContext("7"));
    await vi.waitFor(() => expect(vendor.postReply).toHaveBeenCalledTimes(1));
    const second = await reply(post("7", "reply", { text: "Thanks!" }), routeContext("7"));

    expect(second.status).toBe(409);
    expect((await second.json()).error.code).toBe("reply_in_progress");
    release();
    expect((await first).status).toBe(200);
    expect(vendor.postReply).toHaveBeenCalledTimes(1);
  });

  it("allows posting again after a failed attempt", async () => {
    vendor.getReview.mockResolvedValue(makeReview());
    vendor.postReply.mockRejectedValueOnce(new VendorError("rate_limited", 429)).mockResolvedValueOnce(undefined);

    expect((await reply(post("7", "reply", { text: "Thanks!" }), routeContext("7"))).status).toBe(429);
    expect((await reply(post("7", "reply", { text: "Thanks!" }), routeContext("7"))).status).toBe(200);
  });
});
