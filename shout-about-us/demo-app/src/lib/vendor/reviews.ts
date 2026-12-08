import "server-only";
import type { AiDraft, Review, ReviewPage, Tone } from "@/lib/reviews/types";
import { vendorConfig } from "./config";
import { VendorError } from "./errors";
import { vendorRequest } from "./http";
import { toReview, toReviewPage } from "./normalize";
import { asNumber, asRecord, asString, unwrapData } from "./parse";

const PAGE_SIZE = 25;

export async function listReviews(page = 1): Promise<ReviewPage> {
  const body = await vendorRequest("POST", "/partner/report/review-response/feed", {
    body: { store_id: vendorConfig.locationId, limit: PAGE_SIZE, page, sort_by: "desc" },
  });
  return toReviewPage(body);
}

export async function getReview(reviewId: number): Promise<Review> {
  const body = await vendorRequest("GET", "/response/get/review", {
    query: { review_id: reviewId },
    unprocessableCode: "not_found",
  });
  const review = toReview(unwrapData(body));
  if (!review) throw new VendorError("not_found", 404);
  return review;
}

export async function draftReply(reviewId: number, tone: Tone): Promise<AiDraft> {
  const body = await vendorRequest("POST", "/account/generate-ai-response", {
    body: { store_id: vendorConfig.locationId, review_id: reviewId, tone },
    unprocessableCode: "ai_unavailable",
  });
  const draft = asRecord(unwrapData(body));
  const text = asString(draft.response_text).trim();
  if (!text) throw new VendorError("ai_unavailable", 422);
  return { id: asNumber(draft.ai_review_response_id), text };
}

export async function postReply(reviewId: number, text: string, aiDraftId: number | null): Promise<void> {
  await vendorRequest("POST", "/response/save", {
    body: { review_id: reviewId, response: text, ...(aiDraftId ? { ai_response_id: aiDraftId } : {}) },
  });
}
