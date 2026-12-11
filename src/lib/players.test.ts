import { describe, expect, it } from "vitest";
import { parsePlayerForm } from "./players";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

describe("parsePlayerForm", () => {
  it("accepts a valid player and applies defaults", () => {
    const result = parsePlayerForm(form({ name: "  Aman ", role: "keeper", skill_rating: "7.5" }));
    expect(result).toEqual({
      ok: true,
      data: { name: "Aman", nickname: "", role: "keeper", skill_rating: 7.5, batting_style: "RHB", bowling_style: "none" },
    });
  });

  it("rejects an empty name", () => {
    const result = parsePlayerForm(form({ name: "   ", role: "batter", skill_rating: "5" }));
    expect(result).toEqual({ ok: false, error: "Name is required" });
  });

  it("rejects a rating outside 1 to 10 and unknown roles", () => {
    expect(parsePlayerForm(form({ name: "A", role: "batter", skill_rating: "11" })).ok).toBe(false);
    expect(parsePlayerForm(form({ name: "A", role: "batter", skill_rating: "0" })).ok).toBe(false);
    expect(parsePlayerForm(form({ name: "A", role: "umpire", skill_rating: "5" })).ok).toBe(false);
  });
});
