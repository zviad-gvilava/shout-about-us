import type { AiDraft, AppError, Review, ReviewPage, Tone } from "@/lib/reviews/types";

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError; issues: AppError[] };

const NETWORK_ERROR: AppError = {
  code: "network",
  message: "We couldn't reach the server. Check your connection and try again.",
};

function isAppError(value: unknown): value is AppError {
  const record = value as Partial<AppError> | null;
  return typeof record?.code === "string" && typeof record.message === "string";
}

async function request<T>(url: string, init?: RequestInit): Promise<Result<T>> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    return { ok: false, error: NETWORK_ERROR, issues: [NETWORK_ERROR] };
  }

  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return { ok: true, data: body as T };

  const record = (body ?? {}) as { error?: unknown; issues?: unknown };
  const error = isAppError(record.error) ? record.error : NETWORK_ERROR;
  const issues = Array.isArray(record.issues) ? record.issues.filter(isAppError) : [error];
  return { ok: false, error, issues };
}

const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

export const reviewsApi = {
  list: (page: number) => request<ReviewPage>(`/api/reviews?page=${page}`),
  get: (id: number) => request<Review>(`/api/reviews/${id}`),
  draft: (id: number, tone: Tone) => request<AiDraft>(`/api/reviews/${id}/draft`, post({ tone })),
  reply: (id: number, text: string, aiDraftId: number | null) =>
    request<Review>(`/api/reviews/${id}/reply`, post({ text, aiDraftId })),
};
