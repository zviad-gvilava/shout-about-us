import { describe, expect, it } from "vitest";
import { asBoolean, asNumber, asOptionalString, asPositiveInt, asRecord, unwrapData } from "./parse";

describe("asRecord", () => {
  it("keeps plain objects and replaces anything else with an empty object", () => {
    expect(asRecord({ a: 1 })).toEqual({ a: 1 });
    expect([null, [], "x", 3].map(asRecord)).toEqual([{}, {}, {}, {}]);
  });
});

describe("asNumber", () => {
  it("accepts numbers and numeric strings", () => {
    expect(asNumber(4)).toBe(4);
    expect(asNumber("4.5")).toBe(4.5);
  });

  it("rejects everything else", () => {
    expect([null, "abc", Number.NaN, Infinity, {}].map(asNumber)).toEqual([null, null, null, null, null]);
  });
});

describe("asPositiveInt", () => {
  it("accepts positive whole numbers as numbers or strings", () => {
    expect(asPositiveInt(7)).toBe(7);
    expect(asPositiveInt("9300198")).toBe(9300198);
  });

  it.each([0, -1, 1.5, "abc", "", null, undefined, true, [3]])("rejects %j", (value) => {
    expect(asPositiveInt(value)).toBeNull();
  });
});

describe("asOptionalString and asBoolean", () => {
  it("treats empty strings as missing", () => {
    expect(asOptionalString("")).toBeNull();
    expect(asOptionalString("x")).toBe("x");
  });

  it("uses the fallback for non-booleans", () => {
    expect(asBoolean("true", false)).toBe(false);
    expect(asBoolean(true, false)).toBe(true);
  });
});

describe("unwrapData", () => {
  it("unwraps one or two data levels", () => {
    expect(unwrapData({ data: { id: 1 } })).toEqual({ id: 1 });
    expect(unwrapData({ data: { data: [1, 2] } })).toEqual([1, 2]);
  });

  it("stops after two levels and leaves unwrapped bodies alone", () => {
    expect(unwrapData({ data: { data: { data: 1 } } })).toEqual({ data: 1 });
    expect(unwrapData({ id: 1 })).toEqual({ id: 1 });
  });
});
