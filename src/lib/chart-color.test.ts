import { describe, expect, it } from "vitest";
import { CHART_BAND, chartColor, hexToOklch, isHex } from "./chart-color";

describe("chartColor", () => {
  it("brings the theme's bright cyan and amber into the dark-mode lightness band", () => {
    for (const team of ["#2fb8f0", "#f6b04a"]) {
      const { L } = hexToOklch(chartColor(team));
      expect(L).toBeGreaterThanOrEqual(CHART_BAND.min - 0.01);
      expect(L).toBeLessThanOrEqual(CHART_BAND.max + 0.01);
    }
  });

  it("keeps the hue, so a team stays recognisable", () => {
    for (const team of ["#2fb8f0", "#f6b04a"]) {
      const before = hexToOklch(team).h;
      const after = hexToOklch(chartColor(team)).h;
      expect(Math.abs(before - after)).toBeLessThan(0.08); // about 4.5 degrees
    }
  });

  it("leaves a colour that is already in the band alone", () => {
    expect(chartColor("#2a78d6")).toBe("#2a78d6");
    expect(chartColor(chartColor("#f6b04a"))).toBe(chartColor("#f6b04a"));
  });

  it("falls back to cyan for anything that is not a hex colour", () => {
    expect(isHex("#2FB8F0")).toBe(true);
    expect(isHex("blue")).toBe(false);
    expect(chartColor("blue")).toBe(chartColor("#2fb8f0"));
  });

  it("keeps two team colours clearly different", () => {
    expect(chartColor("#2fb8f0")).not.toBe(chartColor("#f6b04a"));
  });
});
