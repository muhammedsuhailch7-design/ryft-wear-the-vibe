import { describe, expect, it } from "vitest";

import { EMPTY_REVIEW_SUMMARY, starShare } from "@/lib/reviews";

describe("starShare", () => {
  it("returns whole percentages of the review count", () => {
    const summary = { count: 4, average: 3.5, counts: { "1": 1, "2": 0, "3": 0, "4": 2, "5": 1 } };
    expect(starShare(summary, 4)).toBe(50);
    expect(starShare(summary, 5)).toBe(25);
    expect(starShare(summary, 2)).toBe(0);
  });
  it("is zero when there are no reviews", () => {
    expect(starShare(EMPTY_REVIEW_SUMMARY, 5)).toBe(0);
  });
});
