"use client";

import { useMemo, useState } from "react";
import { reviewsApi } from "@/lib/client/api";
import { validateReply } from "@/lib/reviews/reply-rules";
import type { AppError, Review, Tone } from "@/lib/reviews/types";

export function useReplyComposer(review: Review, onPosted: (review: Review) => void) {
  const [text, setText] = useState(review.reply?.text ?? "");
  const [tone, setTone] = useState<Tone>("professional");
  const [aiDraftId, setAiDraftId] = useState<number | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [posting, setPosting] = useState(false);
  const [requestError, setRequestError] = useState<AppError | null>(null);
  const [serverIssues, setServerIssues] = useState<AppError[]>([]);
  const [edited, setEdited] = useState(false);

  const issues = useMemo(() => validateReply(review, text), [review, text]);

  const editText = (value: string) => {
    setText(value);
    setEdited(true);
    setServerIssues([]);
    setRequestError(null);
  };

  const draftWithAi = async () => {
    setDrafting(true);
    setRequestError(null);
    const result = await reviewsApi.draft(review.id, tone);
    setDrafting(false);
    if (!result.ok) return setRequestError(result.error);
    editText(result.data.text);
    setAiDraftId(result.data.id);
  };

  const approve = async () => {
    setPosting(true);
    setRequestError(null);
    const result = await reviewsApi.reply(review.id, text.trim(), aiDraftId);
    setPosting(false);
    if (!result.ok) return setServerIssues(result.issues);
    onPosted(result.data);
  };

  return {
    text,
    tone,
    drafting,
    posting,
    issues,
    edited,
    serverIssues,
    requestError,
    canApprove: issues.length === 0 && !posting && !drafting,
    editText,
    setTone,
    draftWithAi,
    approve,
  };
}
