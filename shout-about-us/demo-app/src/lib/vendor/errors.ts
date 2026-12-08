import "server-only";
import { asRecord, asString } from "./parse";

/** A failed vendor call, already classified into one of the app's error codes. */
export class VendorError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
    this.name = "VendorError";
  }
}

const STATUS_CODES: Record<number, string> = {
  402: "allowance_used",
  404: "not_found",
  429: "rate_limited",
};

function replyRuleCode(body: unknown): string | null {
  const errors = asRecord(asRecord(body).errors);
  return asString(asRecord(errors.reply_rule).code) || null;
}

function mentionsConnection(body: unknown): boolean {
  const record = asRecord(body);
  const errors = asRecord(record.errors);
  const text = `${asString(record.message)} ${Object.keys(errors).join(" ")}`;
  return /connect|posting/i.test(text);
}

function mentionsSameReply(body: unknown): boolean {
  return /same as|identical|differ from the current/i.test(JSON.stringify(body));
}

export function classifyVendorError(status: number, body: unknown, unprocessableCode = "invalid_request"): string {
  const ruleCode = replyRuleCode(body);
  if (ruleCode) return ruleCode;
  if (STATUS_CODES[status]) return STATUS_CODES[status];
  if (status === 400 && mentionsSameReply(body)) return "reply_unchanged";
  if (status === 422) return mentionsConnection(body) ? "not_connected" : unprocessableCode;
  if (status >= 500) return "vendor_unavailable";
  return status === 400 ? "invalid_request" : "unexpected";
}
