import "server-only";
import { errorMessage } from "@/lib/reviews/messages";
import type { AppError } from "@/lib/reviews/types";
import { VendorError } from "@/lib/vendor/errors";

const STATUS_BY_CODE: Record<string, number> = {
  invalid_request: 400,
  not_found: 404,
  rate_limited: 429,
  vendor_unavailable: 503,
  unexpected: 500,
};
const RULE_VIOLATION_STATUS = 422;

export function errorResponse(code: string, status?: number): Response {
  const error: AppError = { code, message: errorMessage(code) };
  return Response.json({ error }, { status: status ?? STATUS_BY_CODE[code] ?? RULE_VIOLATION_STATUS });
}

export function issuesResponse(issues: AppError[]): Response {
  return Response.json({ error: issues[0], issues }, { status: RULE_VIOLATION_STATUS });
}

export function handleRouteError(error: unknown): Response {
  if (error instanceof VendorError) return errorResponse(error.code);
  console.error("Unexpected route error", error);
  return errorResponse("unexpected");
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const body: unknown = await request.json().catch(() => null);
  return body !== null && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
}
