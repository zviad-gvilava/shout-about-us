import type { NextRequest } from "next/server";
import { errorResponse, handleRouteError, readJson } from "@/lib/http/responses";
import { asPositiveInt } from "@/lib/vendor/parse";
import { TONES, type Tone } from "@/lib/reviews/types";
import { aiDraftBlocker } from "@/lib/reviews/reply-rules";
import { draftReply, getReview } from "@/lib/vendor/reviews";

function isTone(value: unknown): value is Tone {
  return TONES.includes(value as Tone);
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/reviews/[id]/draft">) {
  const reviewId = asPositiveInt((await ctx.params).id);
  if (!reviewId) return errorResponse("not_found");
  const tone = (await readJson(request))?.tone;
  if (!isTone(tone)) return errorResponse("invalid_request");

  try {
    const review = await getReview(reviewId);
    const blocker = aiDraftBlocker(review);
    if (blocker) return errorResponse(blocker);
    return Response.json(await draftReply(reviewId, tone));
  } catch (error) {
    return handleRouteError(error);
  }
}
