import { describe, expect, it } from "vitest";
import { defaultSettings, parseSettings, rulesJson } from "./match-settings";

const base = { overs: "6", playersPerSide: "8", ballType: "tennis", widePenalty: "1", noBallPenalty: "1" };

describe("parseSettings", () => {
  it("accepts form-style strings and treats missing checkboxes as off", () => {
    const result = parseSettings({ ...base, freeHit: "on" });
    expect(result).toEqual({
      ok: true,
      data: { ...defaultSettings, freeHit: true, lastManStands: false, maxOversPerBowler: null },
    });
  });

  it("reads an empty bowler limit as no limit and a number as a limit", () => {
    expect(parseSettings({ ...base, maxOversPerBowler: "" })).toMatchObject({ ok: true, data: { maxOversPerBowler: null } });
    expect(parseSettings({ ...base, maxOversPerBowler: "2" })).toMatchObject({ ok: true, data: { maxOversPerBowler: 2 } });
  });

  it("rejects bad overs, players, and a bowler limit above the match length", () => {
    expect(parseSettings({ ...base, overs: "0" }).ok).toBe(false);
    expect(parseSettings({ ...base, overs: "51" }).ok).toBe(false);
    expect(parseSettings({ ...base, overs: "2.5" }).ok).toBe(false);
    expect(parseSettings({ ...base, playersPerSide: "1" }).ok).toBe(false);
    expect(parseSettings({ ...base, ballType: "golf" }).ok).toBe(false);
    expect(parseSettings({ ...base, overs: "4", maxOversPerBowler: "5" })).toEqual({
      ok: false,
      error: "A bowler can't bowl more overs than the match has",
    });
  });

  it("builds the rules JSON the scoring engine needs", () => {
    expect(rulesJson({ ...defaultSettings, notes: "one tip one hand" })).toEqual({
      widePenalty: 1,
      noBallPenalty: 1,
      freeHit: true,
      lastManStands: false,
      maxOversPerBowler: null,
      notes: "one tip one hand",
    });
  });
});
