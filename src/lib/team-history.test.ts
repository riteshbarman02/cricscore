import { describe, expect, it } from "vitest";
import { buildTeammateHistory } from "./team-history";

describe("buildTeammateHistory", () => {
  it("counts shared teams per pair, regardless of order", () => {
    const history = new Map(
      buildTeammateHistory([{ players: ["a", "b", "c"] }, { players: ["b", "a"] }, { players: ["c", "d"] }]),
    );
    expect(history.get("a|b")).toBe(2);
    expect(history.get("a|c")).toBe(1);
    expect(history.get("b|c")).toBe(1);
    expect(history.get("c|d")).toBe(1);
    expect(history.has("a|d")).toBe(false);
  });

  it("is empty with no teams", () => {
    expect(buildTeammateHistory([])).toEqual([]);
  });
});
