import { describe, expect, it } from "vitest";
import { formatDay, formatTime } from "@/lib/format";
import type { Visit } from "@/services/api-types";
import { groupByDay } from "./group-by-day";

// Local times, so the tests pass in any time zone.
const now = new Date(2026, 11, 10, 18, 30);

function visitAt(date: Date, address = "saltmarsh.zz"): Visit {
  return {
    id: `${address}-${date.getTime()}`,
    address,
    title: "Saltmarsh at Low Tide",
    found: true,
    via: "typed",
    referrer: null,
    at: date.toISOString(),
  };
}

describe("formatDay", () => {
  it("names today and yesterday, and dates the rest", () => {
    expect(formatDay(new Date(2026, 11, 10, 0, 5), now)).toBe("Today");
    expect(formatDay(new Date(2026, 11, 9, 23, 59), now)).toBe("Yesterday");
    expect(formatDay(new Date(2026, 11, 1, 9, 0), now)).toBe("Tue 1 Dec");
    expect(formatDay(new Date(2025, 11, 1, 9, 0), now)).toBe("Mon 1 Dec 2025");
  });
});

describe("formatTime", () => {
  it("uses the 24-hour clock", () => {
    expect(formatTime(new Date(2026, 11, 1, 14, 3))).toBe("14:03");
  });
});

describe("groupByDay", () => {
  it("makes one group per day, newest first, keeping the order of visits", () => {
    const visits = [
      visitAt(new Date(2026, 11, 10, 9, 15), "ferry.zz"),
      visitAt(new Date(2026, 11, 10, 9, 0), "lighthouse.zz"),
      visitAt(new Date(2026, 11, 1, 9, 50), "moths.zz"),
      visitAt(new Date(2026, 11, 1, 9, 1), "saltmarsh.zz"),
    ];
    const groups = groupByDay(visits, now);
    expect(groups.map((group) => group.label)).toEqual(["Today", "Tue 1 Dec"]);
    expect(groups[0].visits.map((visit) => visit.address)).toEqual(["ferry.zz", "lighthouse.zz"]);
    expect(groups[1].visits.map((visit) => visit.address)).toEqual(["moths.zz", "saltmarsh.zz"]);
  });

  it("returns nothing for no visits", () => {
    expect(groupByDay([], now)).toEqual([]);
  });
});
