import { describe, expect, it } from "vitest";
import type { Visit } from "@/services/api-types";
import { recentPlaces } from "./recent-places";

function visit(address: string, found = true): Visit {
  return {
    id: `${address}-${Math.random()}`,
    address,
    title: found ? `Title of ${address}` : null,
    found,
    via: "link",
    referrer: null,
    at: "2026-12-10T09:00:00.000Z",
  };
}

describe("recentPlaces", () => {
  it("keeps the newest visit to each site, skips Nowhere, and stops at the limit", () => {
    const visits = [
      visit("ferry.zz"),
      visit("gone.zz", false),
      visit("lighthouse.zz"),
      visit("ferry.zz"),
      visit("moths.zz"),
      visit("saltmarsh.zz"),
    ];
    expect(recentPlaces(visits, 3)).toEqual([
      { address: "ferry.zz", title: "Title of ferry.zz" },
      { address: "lighthouse.zz", title: "Title of lighthouse.zz" },
      { address: "moths.zz", title: "Title of moths.zz" },
    ]);
  });
});
