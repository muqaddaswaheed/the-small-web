import { describe, expect, it } from "vitest";
import { MAX_HREF_LENGTH, parseFrameMessage } from "./frame-messages";

const TOKEN = "current-render";

describe("parseFrameMessage", () => {
  it("accepts the three messages the bridge sends", () => {
    expect(
      parseFrameMessage({ type: "navigate", href: "lighthouse.zz", scrollY: 120, token: TOKEN }, TOKEN),
    ).toEqual({ type: "navigate", href: "lighthouse.zz", scrollY: 120 });
    expect(parseFrameMessage({ type: "scroll", scrollY: 40, token: TOKEN }, TOKEN)).toEqual({
      type: "scroll",
      scrollY: 40,
    });
    expect(parseFrameMessage({ type: "ready", scrollY: 0, token: TOKEN }, TOKEN)).toEqual({
      type: "ready",
      scrollY: 0,
    });
  });

  it("drops messages from another render, or with no token", () => {
    expect(parseFrameMessage({ type: "scroll", scrollY: 1, token: "stale" }, TOKEN)).toBeNull();
    expect(parseFrameMessage({ type: "scroll", scrollY: 1 }, TOKEN)).toBeNull();
    expect(parseFrameMessage({ type: "scroll", scrollY: 1, token: "" }, "")).toBeNull();
  });

  it.each([
    ["a string", "navigate"],
    ["null", null],
    ["an array", [{ type: "ready", scrollY: 0, token: TOKEN }]],
    ["an unknown type", { type: "eval", scrollY: 0, token: TOKEN }],
    ["no scroll position", { type: "ready", token: TOKEN }],
    ["a scroll position that is not a number", { type: "ready", scrollY: "9", token: TOKEN }],
    ["an infinite scroll position", { type: "ready", scrollY: Infinity, token: TOKEN }],
    ["a link without an href", { type: "navigate", scrollY: 0, token: TOKEN }],
    ["a link whose href is not a string", { type: "navigate", href: ["a.zz"], scrollY: 0, token: TOKEN }],
    [
      "a link whose href is too long",
      { type: "navigate", href: "a".repeat(MAX_HREF_LENGTH + 1), scrollY: 0, token: TOKEN },
    ],
  ])("drops %s", (_label, data) => {
    expect(parseFrameMessage(data, TOKEN)).toBeNull();
  });

  it("treats a negative scroll position as the top", () => {
    expect(parseFrameMessage({ type: "scroll", scrollY: -30, token: TOKEN }, TOKEN)).toEqual({
      type: "scroll",
      scrollY: 0,
    });
  });
});
