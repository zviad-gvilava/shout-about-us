import type { NextRequest } from "next/server";
import { handleRouteError } from "@/lib/http/responses";
import { listReviews } from "@/lib/vendor/reviews";

export async function GET(request: NextRequest) {
  const page = Number(request.nextUrl.searchParams.get("page")) || 1;
  try {
    return Response.json(await listReviews(page));
  } catch (error) {
    return handleRouteError(error);
  }
}
