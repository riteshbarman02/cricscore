import { describe, expect, it } from "vitest";
import { aggregate, battingPoints, bowlingPoints, matchPlayers, playerOfTheMatch, type MatchInput } from "./stats";
import { defaultRules, type BallEntry, type BallInput, type Entry, type EventEntry, type Rules } from "./scoring/types";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

const rules: Rules = { ...defaultRules, overs: 2, playersPerSide: 4 };

let seq = 0;
const ball = (input: Partial<BallInput> = {}): BallEntry => ({ kind: "ball", seq: ++seq, runsBat: 0, extraType: "none", extraRuns: 0, ...input });
const event = (e: DistributiveOmit<EventEntry, "kind" | "seq">): Entry => ({ kind: "event", seq: ++seq, ...e }) as Entry;

/**
 * t1 (a b c d) bat first against w: a hits 4, 6, 1; b is caught by x off the 4th ball; c scores 1. = 12.
 * t2 (w x y z) chase 13 against a: w hits 6, 6, 1 = 13 and wins.
 */
function match(id = "m1", date = "2026-06-01", fielding: Partial<BallInput["wicket"]> = { type: "caught" }): MatchInput {
  seq = 0;
  const first: Entry[] = [
    event({ type: "openers", striker: "a", nonStriker: "b", bowler: "w" }),
    ball({ runsBat: 4 }),
    ball({ runsBat: 6 }),
    ball({ runsBat: 1 }),
    ball({ wicket: { type: "caught", dismissed: "b", fielder: "x", ...fielding } as NonNullable<BallInput["wicket"]> }),
    event({ type: "new_batter", playerId: "c" }),
    ball({ runsBat: 0 }),
    ball({ runsBat: 1 }),
    event({ type: "innings_end" }),
  ];
  seq = 0;
  const second: Entry[] = [
    event({ type: "openers", striker: "w", nonStriker: "x", bowler: "a" }),
    ball({ runsBat: 6 }),
    ball({ runsBat: 6 }),
    ball({ runsBat: 1 }),
  ];
  return {
    id,
    date,
    winnerTeamId: "t2",
    teams: { t1: ["a", "b", "c", "d"], t2: ["w", "x", "y", "z"] },
    innings: [
      { battingTeamId: "t1", bowlingTeamId: "t2", entries: first, rules, target: null },
      { battingTeamId: "t2", bowlingTeamId: "t1", entries: second, rules, target: 13 },
    ],
  };
}

const find = (players: ReturnType<typeof matchPlayers>, id: string) => players.find((p) => p.playerId === id)!;

describe("MVP points", () => {
  it("batting: runs plus a point per four and two per six, with a strike-rate bonus after 10 balls", () => {
    expect(battingPoints(14, 3, 1, 1)).toBe(14 + 1 + 2);
    expect(battingPoints(30, 10, 2, 1)).toBe(30 + 2 + 2 + 15); // strike rate 300 -> capped bonus 15
    expect(battingPoints(5, 12, 0, 0)).toBe(5); // slow, no bonus
  });

  it("bowling: 20 a wicket, 10 a maiden, and an economy bonus over at least one over", () => {
    expect(bowlingPoints(12, 6, 2, 1)).toBe(40 + 10 + 10); // economy 3 -> (8-3)*2 = 10
    expect(bowlingPoints(6, 14, 1, 0)).toBe(20); // expensive: no bonus
    expect(bowlingPoints(3, 0, 0, 0)).toBe(0); // under an over: no economy bonus
  });
});

describe("matchPlayers", () => {
  const players = matchPlayers(match());

  it("lists everyone on both teams, including players who did nothing", () => {
    expect(players).toHaveLength(8);
    expect(find(players, "d")).toMatchObject({ batted: false, runs: 0, mvp: 0 });
  });

  it("batting and bowling from the scorecard", () => {
    expect(find(players, "a")).toMatchObject({ batted: true, runs: 11, balls: 3, fours: 1, sixes: 1, out: false });
    expect(find(players, "b")).toMatchObject({ batted: true, runs: 0, balls: 1, out: true });
    expect(find(players, "w")).toMatchObject({ runs: 13, balls: 3, sixes: 2, ballsBowled: 6, runsConceded: 12, wickets: 1 });
  });

  it("credits the catch to the fielder", () => {
    expect(find(players, "x").catches).toBe(1);
    expect(find(players, "x").mvp).toBe(8);
  });

  it("adds up MVP points across batting, bowling and fielding", () => {
    expect(find(players, "w").mvp).toBe(13 + 2 * 2 + 20); // 17 batting + 20 for the wicket
  });

  it("credits a caught-and-bowled to the bowler", () => {
    seq = 0;
    const m: MatchInput = {
      id: "cb",
      date: "2026-06-01",
      winnerTeamId: null,
      teams: { t1: ["a", "b"], t2: ["w", "x"] },
      innings: [
        {
          battingTeamId: "t1",
          bowlingTeamId: "t2",
          rules: { ...rules, playersPerSide: 2 },
          target: null,
          entries: [event({ type: "openers", striker: "a", nonStriker: "b", bowler: "w" }), ball({ wicket: { type: "caught_bowled", dismissed: "a" } })],
        },
      ],
    };
    const result = matchPlayers(m);
    expect(find(result, "w")).toMatchObject({ catches: 1, wickets: 1 });
  });

  it("does not credit a fielder or a wicket for a bowled on a free hit", () => {
    seq = 0;
    const m: MatchInput = {
      id: "fh",
      date: "2026-06-01",
      winnerTeamId: null,
      teams: { t1: ["a", "b"], t2: ["w", "x"] },
      innings: [
        {
          battingTeamId: "t1",
          bowlingTeamId: "t2",
          rules: { ...rules, playersPerSide: 3 },
          target: null,
          entries: [
            event({ type: "openers", striker: "a", nonStriker: "b", bowler: "w" }),
            ball({ extraType: "no_ball", extraRuns: 1 }),
            ball({ wicket: { type: "caught", dismissed: "a", fielder: "x" } }),
          ],
        },
      ],
    };
    const result = matchPlayers(m);
    expect(find(result, "a").out).toBe(false);
    expect(find(result, "x").catches).toBe(0);
    expect(find(result, "w").wickets).toBe(0);
  });
});

describe("playerOfTheMatch", () => {
  it("is the best performer on the winning side", () => {
    expect(playerOfTheMatch(matchPlayers(match()), "t2")).toBe("w");
  });

  it("looks at everyone when nobody won, and is null when nobody scored", () => {
    expect(playerOfTheMatch(matchPlayers(match()), null)).toBe("w");
    expect(playerOfTheMatch(matchPlayers({ ...match(), innings: [] }), "t2")).toBeNull();
  });
});

describe("aggregate", () => {
  const totals = aggregate([match("m1", "2026-06-01"), match("m2", "2026-06-08")]);
  const w = totals.get("w")!;
  const b = totals.get("b")!;

  it("counts matches, wins and Player of the Match awards", () => {
    expect(w).toMatchObject({ matches: 2, wins: 2, potm: 2 });
    expect(totals.get("a")).toMatchObject({ matches: 2, wins: 0, potm: 0 });
  });

  it("batting career: totals, not-outs, highest score, average and strike rate", () => {
    expect(w.batting).toMatchObject({ innings: 2, runs: 26, balls: 6, sixes: 4, notOuts: 2, highest: { runs: 13, balls: 3, notOut: true } });
    expect(w.batting.average).toBeNull(); // never out
    expect(w.batting.strikeRate).toBeCloseTo(433.3, 1);
    expect(totals.get("a")!.batting.highest).toEqual({ runs: 11, balls: 3, notOut: true });
  });

  it("ducks and averages for a batter who was dismissed", () => {
    expect(b.batting).toMatchObject({ innings: 2, runs: 0, ducks: 2, notOuts: 0, average: 0 });
  });

  it("bowling career: wickets, economy, best figures", () => {
    expect(w.bowling).toMatchObject({ innings: 2, balls: 12, runs: 24, wickets: 2, best: { wickets: 1, runs: 12 } });
    expect(w.bowling.economy).toBe(12);
    expect(w.bowling.average).toBe(12);
    expect(w.bowling.strikeRate).toBe(6);
  });

  it("fielding and MVP totals", () => {
    expect(totals.get("x")!.fielding.catches).toBe(2);
    expect(w.mvp).toBe(74);
  });

  it("keeps only the last five innings as form", () => {
    const many = aggregate(Array.from({ length: 7 }, (_, i) => match(`m${i}`, `2026-06-0${i + 1}`)));
    expect(many.get("w")!.form.batting).toHaveLength(5);
    expect(many.get("w")!.form.bowling).toHaveLength(5);
    expect(many.get("w")!.matches).toBe(7);
  });

  it("has no totals for an empty list", () => {
    expect(aggregate([]).size).toBe(0);
  });
});
