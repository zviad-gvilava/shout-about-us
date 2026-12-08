import { describe, expect, it } from "vitest";
import { classifyVendorError } from "./errors";

describe("classifyVendorError", () => {
  it("prefers the vendor's reply-rule code over the status", () => {
    const body = { message: "Invalid", errors: { reply_rule: { code: "response_contains_link" } } };
    expect(classifyVendorError(422, body)).toBe("response_contains_link");
  });

  it.each([
    [402, "allowance_used"],
    [404, "not_found"],
    [429, "rate_limited"],
    [500, "vendor_unavailable"],
    [503, "vendor_unavailable"],
    [401, "unexpected"],
  ])("maps status %i to %s", (status, code) => {
    expect(classifyVendorError(status, { message: "x" })).toBe(code);
  });

  it("recognises a reply that matches the posted one", () => {
    expect(classifyVendorError(400, { message: "The response must differ from the current response." })).toBe(
      "reply_unchanged",
    );
    expect(classifyVendorError(400, { message: "Bad input" })).toBe("invalid_request");
  });

  it("recognises a review site that isn't connected", () => {
    expect(classifyVendorError(422, { message: "Review site is not connected" })).toBe("not_connected");
    expect(classifyVendorError(422, { errors: { posting: ["disabled"] } })).toBe("not_connected");
  });

  it("uses the caller's code for other 422 answers", () => {
    expect(classifyVendorError(422, { message: "Unprocessable" })).toBe("invalid_request");
    expect(classifyVendorError(422, { message: "Unprocessable" }, "ai_unavailable")).toBe("ai_unavailable");
  });

  it("copes with bodies that aren't JSON objects", () => {
    expect(classifyVendorError(500, null)).toBe("vendor_unavailable");
    expect(classifyVendorError(422, "oops")).toBe("invalid_request");
  });
});
