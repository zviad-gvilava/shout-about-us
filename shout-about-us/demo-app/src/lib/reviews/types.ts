export const TONES = ["professional", "casual", "empathetic", "apologetic", "grateful", "neutral"] as const;
export type Tone = (typeof TONES)[number];

export type ReplyBlockReason = "reply_window_closed" | "reply_already_sent" | "reply_rejected" | "unknown";

export interface ReplyRules {
  maxLength: number;
  maxBytes: number | null;
  aiAvailable: boolean;
  blocksEmoji: boolean;
  replyWindowDays: number | null;
  canReply: boolean;
  canDelete: boolean;
  blockReason: ReplyBlockReason | null;
}

export type ReplyState = "pending" | "posted" | "failed";

export interface Reply {
  text: string;
  state: ReplyState;
  failureCode: string | null;
  date: string | null;
}

export interface Review {
  id: number;
  site: { id: number; name: string; color: string; logo: string | null };
  reviewer: string;
  rating: number | null;
  text: string;
  date: string | null;
  reply: Reply | null;
  rules: ReplyRules;
}

export interface ReviewPage {
  reviews: Review[];
  page: number;
  lastPage: number;
}

export interface AiDraft {
  id: number | null;
  text: string;
}

export interface AppError {
  code: string;
  message: string;
}
