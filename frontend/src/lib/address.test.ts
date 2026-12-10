import { describe, expect, it } from "vitest";
import {
  MAX_ADDRESS_LENGTH,
  isValidAddress,
  normalizeAddress,
  parseAddress,
} from "./address";

/** Three 63-character labels, then one label of `size` characters, then `.zz`. */
function longAddress(size: number): string {
  const label = "a".repeat(63);
  return `${label}.${label}.${label}.${"a".repeat(size)}.zz`;
}

describe("normalizeAddress", () => {
  it("trims, lowercases and drops trailing slashes", () => {
    expect(normalizeAddress(" LightHouse.ZZ/ ")).toBe("lighthouse.zz");
    expect(normalizeAddress("lighthouse.zz//")).toBe("lighthouse.zz");
  });
});

describe("parseAddress (same table as the API)", () => {
  it.each([
    [" SaltMarsh.ZZ/ ", "saltmarsh.zz"],
    ["lighthouse.zz", "lighthouse.zz"],
    ["notes.harbour.zz", "notes.harbour.zz"],
    ["route-66.zz", "route-66.zz"],
    ["a.zz", "a.zz"],
  ])("accepts %j as %j", (input, expected) => {
    expect(parseAddress(input)).toBe(expected);
  });

  it.each([
    "light house",
    "light house.zz",
    "no_dots",
    "no_dots.zz",
    "-bad-.zz",
    "-bad.zz",
    "bad-.zz",
    "lighthouse..zz",
    ".zz",
    "zz",
    "",
    "   ",
    "google.com",
    "lighthouse.zz.",
    "http://lighthouse.zz",
    "lighthouse.zz/page",
    "#top",
    "javascript:alert(1)",
    `${"a".repeat(64)}.zz`,
  ])("rejects %j", (input) => {
    expect(parseAddress(input)).toBeNull();
  });

  it(`accepts ${MAX_ADDRESS_LENGTH} characters and rejects more`, () => {
    expect(isValidAddress(longAddress(58))).toBe(true);
    expect(isValidAddress(longAddress(59))).toBe(false);
  });
});
