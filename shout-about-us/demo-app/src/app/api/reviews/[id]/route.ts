import type { NextRequest } from "next/server";
import { errorResponse, handleRouteError } from "@/lib/http/responses";
import { asPositiveInt } from "@/lib/vendor/parse";
import { getReview } from "@/lib/vendor/reviews";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/reviews/[id]">) {
  const reviewId = asPositiveInt((await ctx.params).id);
  if (!reviewId) return errorResponse("not_found");
  try {
    return Response.json(await getReview(reviewId));
  } catch (error) {
    return handleRouteError(error);
  }
}
