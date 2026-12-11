import { describe, expect, it } from "vitest";
import { buildBoards, minimums } from "./leaderboards";
import { filterByRange, parseRange } from "./stats-range";
import type { MatchInput, PlayerTotals } from "./stats";

type Patch = Partial<Omit<PlayerTotals, "batting" | "bowling">> & {
  batting?: Partial<PlayerTotals["batting"]>;
  bowling?: Partial<PlayerTotals["bowling"]>;
};

const player = (id: string, patch: Patch = {}): PlayerTotals => {
  const { batting, bowling, ...rest } = patch;
  return {
    playerId: id,
    matches: 4,
    wins: 2,
    mvp: 0,
    potm: 0,
    fielding: { catches: 0, runOuts: 0, stumpings: 0 },
    form: { batting: [], bowling: [] },
    ...rest,
    batting: { innings: 0, runs: 0, balls: 0, fours: 0, sixes: 0, notOuts: 0, highest: null, fifties: 0, thirties: 0, ducks: 0, average: null, strikeRate: null, ...batting },
    bowling: { innings: 0, balls: 0, runs: 0, wickets: 0, maidens: 0, best: null, threeFers: 0, economy: null, average: null, strikeRate: null, ...bowling },
  };
};

describe("buildBoards", () => {
  const totals = [
    player("a", { mvp: 120, potm: 2, batting: { innings: 4, runs: 80, balls: 40, fours: 6, sixes: 3, highest: { runs: 41, balls: 18, notOut: true }, average: 26.7, strikeRate: 200 } }),
    player("b", { mvp: 90, batting: { innings: 4, runs: 95, balls: 80, fours: 9, sixes: 1, highest: { runs: 52, balls: 30, notOut: false }, average: 31.7, strikeRate: 118.8 } }),
    player("c", { bowling: { innings: 4, balls: 48, runs: 60, wickets: 7, best: { wickets: 3, runs: 9 }, economy: 7.5 } }),
    player("d", { bowling: { innings: 3, balls: 36, runs: 40, wickets: 7, best: { wickets: 3, runs: 12 }, economy: 6.67 } }),
    player("e", { matches: 1, wins: 1, bowling: { innings: 1, balls: 6, runs: 1, wickets: 1, best: { wickets: 1, runs: 1 }, economy: 1 }, batting: { innings: 1, runs: 6, balls: 2, strikeRate: 300 } }),
  ];
  const boards = buildBoards(totals);

  it("ranks most runs, with the average and strike rate as context", () => {
    expect(boards.runs.map((r) => r.playerId)).toEqual(["b", "a", "e"]);
    expect(boards.runs[0]).toEqual({ playerId: "b", label: "95", detail: "4 inn · avg 31.7 · SR 118.8" });
  });

  it("breaks a tie on wickets by who played more matches, then by id", () => {
    expect(boards.wickets.map((r) => r.playerId).slice(0, 2)).toEqual(["c", "d"]);
  });

  it("best bowling puts more wickets first, then fewer runs", () => {
    expect(boards.bestBowling.map((r) => r.label)).toEqual(["3/9", "3/12", "1/1"]);
  });

  it("highest score marks a not-out innings with a star", () => {
    expect(boards.highest[0]).toMatchObject({ playerId: "b", label: "52" });
    expect(boards.highest.find((r) => r.playerId === "a")?.label).toBe("41*");
  });

  it("applies minimums to strike rate and economy so one lucky ball cannot top them", () => {
    expect(boards.strikeRate.map((r) => r.playerId)).toEqual(["a", "b"]); // e faced only 2 balls
    expect(boards.economy.map((r) => r.playerId)).toEqual(["d", "c"]); // lower is better; e bowled one over
    expect(minimums.strikeRateBalls).toBeGreaterThan(2);
  });

  it("ranks MVP and Player of the Match awards, leaving out zeros", () => {
    expect(boards.mvp.map((r) => r.playerId)).toEqual(["a", "b"]);
    expect(boards.potm).toEqual([{ playerId: "a", label: "2", detail: "4 matches" }]);
  });

  it("win rate needs a few matches", () => {
    expect(boards.winRate.some((r) => r.playerId === "e")).toBe(false);
    expect(boards.winRate[0]).toMatchObject({ label: "50%", detail: "2 of 4" });
  });

  it("limits each board", () => {
    expect(buildBoards(totals, 1).runs).toHaveLength(1);
    expect(buildBoards([]).runs).toEqual([]);
  });
});

const day = (id: string, date: string): MatchInput => ({ id, date, winnerTeamId: null, teams: {}, innings: [] });

describe("stats range", () => {
  const matches = [day("1", "2025-12-20"), day("2", "2026-01-10"), day("3", "2026-02-01"), day("4", "2026-02-08"), day("5", "2026-02-15"), day("6", "2026-02-22"), day("7", "2026-03-01"), day("8", "2026-03-01")];
  const today = new Date("2026-03-05T10:00:00");

  it("filters to this calendar year", () => {
    expect(filterByRange(matches, "year", today).map((m) => m.id)).toEqual(["2", "3", "4", "5", "6", "7", "8"]);
  });

  it("keeps every match from the last five match days (two matches on one day count as one day)", () => {
    expect(filterByRange(matches, "recent", today).map((m) => m.id)).toEqual(["3", "4", "5", "6", "7", "8"]);
  });

  it("leaves everything for all time", () => {
    expect(filterByRange(matches, "all", today)).toHaveLength(8);
  });

  it("reads the range from the address bar and ignores nonsense", () => {
    expect(parseRange("year")).toBe("year");
    expect(parseRange(["recent", "all"])).toBe("recent");
    expect(parseRange("bogus")).toBe("all");
    expect(parseRange(undefined)).toBe("all");
  });
});
