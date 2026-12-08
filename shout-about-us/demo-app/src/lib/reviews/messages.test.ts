import { describe, expect, it } from "vitest";
import { errorMessage, postFailureMessage } from "./messages";

describe("errorMessage", () => {
  it("returns the reply-rule message for a rule code", () => {
    expect(errorMessage("response_contains_link")).toMatch(/links/);
  });

  it("returns the general message for an app code", () => {
    expect(errorMessage("rate_limited")).toMatch(/Too many requests/);
  });

  it("falls back to a friendly message for unknown codes", () => {
    expect(errorMessage("E_SOMETHING_RAW_42")).toBe(errorMessage("unexpected"));
  });

  it("never shows the raw code", () => {
    for (const code of ["not_connected", "assistant_not_configured", "reply_window_closed", "made_up_code"]) {
      expect(errorMessage(code)).not.toContain(code);
    }
  });
});

describe("postFailureMessage", () => {
  it("explains a known review-site failure", () => {
    expect(postFailureMessage("comments_disabled")).toBe("Replies are turned off for this listing.");
  });

  it("falls back when the code is missing or unknown", () => {
    const fallback = "The review site didn't accept this reply.";
    expect(postFailureMessage(null)).toBe(fallback);
    expect(postFailureMessage("weird_vendor_code")).toBe(fallback);
  });
});
