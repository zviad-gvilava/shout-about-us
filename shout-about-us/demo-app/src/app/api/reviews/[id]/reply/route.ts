import type { NextRequest } from "next/server";
import { errorResponse, handleRouteError, issuesResponse, readJson } from "@/lib/http/responses";
import { asPositiveInt } from "@/lib/vendor/parse";
import { validateReply } from "@/lib/reviews/reply-rules";
import { getReview, postReply } from "@/lib/vendor/reviews";

const postsInFlight = new Set<number>();

function optionalId(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

/** Posts a reply. Only the Approve action calls this, and the rules are checked again on the server. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/reviews/[id]/reply">) {
  const reviewId = asPositiveInt((await ctx.params).id);
  if (!reviewId) return errorResponse("not_found");
  const body = await readJson(request);
  if (typeof body?.text !== "string") return errorResponse("reply_empty");
  if (postsInFlight.has(reviewId)) return errorResponse("reply_in_progress", 409);

  postsInFlight.add(reviewId);
  try {
    const review = await getReview(reviewId);
    const issues = validateReply(review, body.text);
    if (issues.length > 0) return issuesResponse(issues);

    await postReply(reviewId, body.text.trim(), optionalId(body.aiDraftId));
    return Response.json(await getReview(reviewId));
  } catch (error) {
    return handleRouteError(error);
  } finally {
    postsInFlight.delete(reviewId);
  }
}
