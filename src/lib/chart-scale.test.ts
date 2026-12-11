import { describe, expect, it } from "vitest";
import { niceTicks, overTicks } from "./chart-scale";

describe("niceTicks", () => {
  it("rounds the top of the axis up to a clean number", () => {
    expect(niceTicks(27)).toEqual({ max: 30, ticks: [0, 10, 20, 30] });
    expect(niceTicks(14, 4)).toEqual({ max: 15, ticks: [0, 5, 10, 15] });
  });

  it("always starts at zero and covers the data", () => {
    for (const max of [1, 3, 6, 9, 17, 54, 120, 333]) {
      const { ticks, max: top } = niceTicks(max);
      expect(ticks[0]).toBe(0);
      expect(top).toBeGreaterThanOrEqual(max);
      expect(ticks.at(-1)).toBe(top);
    }
  });

  it("copes with empty or invalid data", () => {
    expect(niceTicks(0)).toEqual({ max: 1, ticks: [0, 1] });
    expect(niceTicks(Number.NaN)).toEqual({ max: 1, ticks: [0, 1] });
  });
});

describe("overTicks", () => {
  it("labels every over in a short match and thins out a long one", () => {
    expect(overTicks(6)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    const long = overTicks(20);
    expect(long.length).toBeLessThanOrEqual(10);
    expect(long[0]).toBe(0);
    expect(long.at(-1)).toBe(20);
  });
});
