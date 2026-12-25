import { describe, it, expect } from "vitest";
import { isStale, STALE_THRESHOLD_DAYS } from "@/lib/utils/freshness";

describe("Data Freshness Utility (isStale)", () => {
  const fixedNow = new Date("2026-12-22T00:00:00.000Z");

  it("uses 90 days as the single threshold constant", () => {
    expect(STALE_THRESHOLD_DAYS).toBe(90);
  });

  it("returns true when checkedAt is null, undefined, or invalid date", () => {
    expect(isStale(null, fixedNow)).toBe(true);
    expect(isStale(undefined, fixedNow)).toBe(true);
    expect(isStale("not-a-date", fixedNow)).toBe(true);
  });

  it("returns false when checkedAt is within or exactly 90 days ago", () => {
    const exactly90DaysAgo = new Date(
      fixedNow.getTime() - 90 * 24 * 60 * 60 * 1000
    );
    const tenDaysAgo = new Date(fixedNow.getTime() - 10 * 24 * 60 * 60 * 1000);

    expect(isStale(exactly90DaysAgo, fixedNow)).toBe(false);
    expect(isStale(tenDaysAgo, fixedNow)).toBe(false);
  });

  it("returns true when checkedAt is older than 90 days", () => {
    const ninetyOneDaysAgo = new Date(
      fixedNow.getTime() - 91 * 24 * 60 * 60 * 1000
    );
    expect(isStale(ninetyOneDaysAgo, fixedNow)).toBe(true);
  });
});
