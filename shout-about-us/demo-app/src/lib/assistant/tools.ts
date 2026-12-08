import "server-only";
import { errorMessage } from "@/lib/reviews/messages";
import type { Review } from "@/lib/reviews/types";
import { VendorError } from "@/lib/vendor/errors";
import { asPositiveInt } from "@/lib/vendor/parse";
import { getReview, listReviews } from "@/lib/vendor/reviews";
import { CUSTOM_TOOLS } from "./definition";

export interface ToolOutcome {
  text: string;
  isError: boolean;
}

const SUMMARY_TEXT_LIMIT = 400;

function summarize(review: Review) {
  return {
    id: review.id,
    site: review.site.name,
    reviewer: review.reviewer,
    rating: review.rating,
    date: review.date,
    text: review.text.slice(0, SUMMARY_TEXT_LIMIT),
    reply: review.reply ? { state: review.reply.state, text: review.reply.text } : null,
    can_reply: review.rules.canReply,
  };
}

async function runTool(name: string, input: Record<string, unknown>): Promise<unknown> {
  if (name === CUSTOM_TOOLS.listReviews) {
    const page = await listReviews(asPositiveInt(input.page) ?? 1);
    return { page: page.page, last_page: page.lastPage, reviews: page.reviews.map(summarize) };
  }
  if (name === CUSTOM_TOOLS.getReview) {
    const id = asPositiveInt(input.review_id);
    if (id === null) throw new VendorError("invalid_request", 400);
    const review = await getReview(id);
    return { ...summarize(review), text: review.text, rules: review.rules };
  }
  throw new VendorError("invalid_request", 400);
}

export async function runCustomTool(name: string, input: Record<string, unknown>): Promise<ToolOutcome> {
  try {
    return { text: JSON.stringify(await runTool(name, input)), isError: false };
  } catch (error) {
    const code = error instanceof VendorError ? error.code : "unexpected";
    return { text: errorMessage(code), isError: true };
  }
}
