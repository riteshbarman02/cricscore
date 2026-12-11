import { describe, expect, it } from "vitest";
import { computeInnings, matchResult, validateBall } from "./engine";
import { defaultRules, type BallInput, type Entry, type Rules } from "./types";

const rules: Rules = { ...defaultRules, overs: 2, playersPerSide: 4 };

const openers: Entry = { kind: "event", seq: 0, type: "openers", striker: "a", nonStriker: "b", bowler: "x" };

let seq = 0;
const ball = (input: Partial<BallInput> = {}): Entry => ({
  kind: "ball",
  seq: ++seq,
  runsBat: 0,
  extraType: "none",
  extraRuns: 0,
  ...input,
});

describe("strike rotation and totals", () => {
  it("swaps strike on odd runs", () => {
    seq = 0;
    const s = computeInnings([openers, ball({ runsBat: 1 })], rules);
    expect(s.total).toBe(1);
    expect(s.striker).toBe("b");
    expect(s.nonStriker).toBe("a");
  });

  it("keeps strike on even runs and counts fours and sixes", () => {
    seq = 0;
    const s = computeInnings([openers, ball({ runsBat: 4 }), ball({ runsBat: 6 }), ball({ runsBat: 2 })], rules);
    const a = s.batting.find((b) => b.playerId === "a")!;
    expect(s.total).toBe(12);
    expect(a).toMatchObject({ runs: 12, balls: 3, fours: 1, sixes: 1 });
    expect(s.striker).toBe("a");
  });

  it("swaps strike at the end of an over and asks for a new bowler", () => {
    seq = 0;
    const s = computeInnings([openers, ...Array.from({ length: 6 }, () => ball())], rules);
    expect(s.legalBalls).toBe(6);
    expect(s.overs).toBe("1.0");
    expect(s.striker).toBe("b");
    expect(s.needsNewBowler).toBe(true);
    expect(s.bowler).toBeNull();
    expect(s.bowling[0].maidens).toBe(1);
  });
});

describe("extras", () => {
  it("does not count a wide as a legal ball or a ball faced, and charges the bowler", () => {
    seq = 0;
    const s = computeInnings([openers, ball({ extraType: "wide", extraRuns: 1 })], rules);
    expect(s.total).toBe(1);
    expect(s.legalBalls).toBe(0);
    expect(s.batting.find((b) => b.playerId === "a")!.balls).toBe(0);
    expect(s.bowling[0]).toMatchObject({ runs: 1, wides: 1, legalBalls: 0 });
    expect(s.extras.wide).toBe(1);
    expect(s.striker).toBe("a");
  });

  it("swaps strike when batters run on a wide (wide plus one run)", () => {
    seq = 0;
    const s = computeInnings([openers, ball({ extraType: "wide", extraRuns: 2 })], rules);
    expect(s.striker).toBe("b");
  });

  it("credits runs off a no-ball to the batter and the penalty to extras, then gives a free hit", () => {
    seq = 0;
    const s = computeInnings([openers, ball({ extraType: "no_ball", extraRuns: 1, runsBat: 4 })], rules);
    expect(s.total).toBe(5);
    expect(s.legalBalls).toBe(0);
    expect(s.batting.find((b) => b.playerId === "a")).toMatchObject({ runs: 4, balls: 1, fours: 1 });
    expect(s.bowling[0].runs).toBe(5);
    expect(s.isFreeHit).toBe(true);
  });

  it("charges byes and leg byes to extras only, not the bowler, and they do not break a maiden", () => {
    seq = 0;
    const balls = [ball({ extraType: "bye", extraRuns: 2 }), ...Array.from({ length: 5 }, () => ball())];
    const s = computeInnings([openers, ...balls], rules);
    expect(s.total).toBe(2);
    expect(s.extras.bye).toBe(2);
    expect(s.bowling[0].runs).toBe(0);
    expect(s.bowling[0].maidens).toBe(1);
    expect(s.batting.find((b) => b.playerId === "a")!.runs).toBe(0);
  });

  it("a wide in the over means it is not a maiden and the over needs a seventh delivery", () => {
    seq = 0;
    const balls = [ball({ extraType: "wide", extraRuns: 1 }), ...Array.from({ length: 5 }, () => ball())];
    const s = computeInnings([openers, ...balls], rules);
    expect(s.legalBalls).toBe(5);
    expect(s.needsNewBowler).toBe(false);
  });
});

describe("wickets", () => {
  it("removes the batter, credits the bowler, records fall of wicket and needs a new batter", () => {
    seq = 0;
    const s = computeInnings(
      [openers, ball({ runsBat: 2 }), ball({ wicket: { type: "bowled", dismissed: "a" } })],
      rules,
    );
    expect(s.wickets).toBe(1);
    expect(s.striker).toBeNull();
    expect(s.needsNewBatter).toBe(true);
    expect(s.bowling[0].wickets).toBe(1);
    expect(s.fallOfWickets[0]).toMatchObject({ wicketNo: 1, score: 2, playerId: "a", overs: "0.2" });
    expect(s.batting.find((b) => b.playerId === "a")).toMatchObject({ out: true, howOut: "bowled" });
  });

  it("a new batter takes the vacant end", () => {
    seq = 0;
    const s = computeInnings(
      [openers, ball({ wicket: { type: "caught", dismissed: "a", fielder: "z" } }), { kind: "event", seq: 99, type: "new_batter", playerId: "c" }],
      rules,
    );
    expect(s.striker).toBe("c");
    expect(s.nonStriker).toBe("b");
    expect(s.needsNewBatter).toBe(false);
  });

  it("does not credit the bowler for a run out", () => {
    seq = 0;
    const s = computeInnings([openers, ball({ runsBat: 1, wicket: { type: "run_out", dismissed: "b" } })], rules);
    expect(s.wickets).toBe(1);
    expect(s.bowling[0].wickets).toBe(0);
    // the single run is taken first (ends swap), then the dismissed batter is removed from wherever he stands
    expect(s.striker).toBeNull();
    expect(s.nonStriker).toBe("a");
  });

  it("ignores a bowled dismissal on a free hit but still allows a run out", () => {
    seq = 0;
    const entries: Entry[] = [
      openers,
      ball({ extraType: "no_ball", extraRuns: 1 }),
      ball({ wicket: { type: "bowled", dismissed: "a" } }),
    ];
    expect(computeInnings(entries, rules).wickets).toBe(0);
    seq = 0;
    const withRunOut: Entry[] = [
      openers,
      ball({ extraType: "no_ball", extraRuns: 1 }),
      ball({ wicket: { type: "run_out", dismissed: "a" } }),
    ];
    expect(computeInnings(withRunOut, rules).wickets).toBe(1);
  });

  it("shows a protected free-hit dismissal as a normal ball, not a wicket", () => {
    seq = 0;
    const s = computeInnings(
      [openers, ball({ extraType: "no_ball", extraRuns: 1 }), ball({ wicket: { type: "bowled", dismissed: "a" } })],
      rules,
    );
    expect(s.thisOver.map((c) => c.kind)).toEqual(["no_ball", "dot"]);
    seq = 0;
    const realWicket = computeInnings([openers, ball({ wicket: { type: "bowled", dismissed: "a" } })], rules);
    expect(realWicket.thisOver.map((c) => c.kind)).toEqual(["wicket"]);
  });

  it("ends the innings when all out", () => {
    seq = 0;
    const entries: Entry[] = [openers];
    const out = (id: string, next: string) => {
      entries.push(ball({ wicket: { type: "bowled", dismissed: id } }));
      entries.push({ kind: "event", seq: ++seq, type: "new_batter", playerId: next });
    };
    out("a", "c");
    out("c", "d");
    entries.push(ball({ wicket: { type: "bowled", dismissed: "d" } }));
    const s = computeInnings(entries, rules);
    expect(s.wickets).toBe(3);
    expect(s.isOver).toBe(true);
    expect(s.overReason).toBe("all_out");
  });
});

describe("innings end and result", () => {
  it("ends when the overs are bowled", () => {
    seq = 0;
    const secondOver: Entry = { kind: "event", seq: 6.5, type: "new_bowler", playerId: "y" };
    const balls = Array.from({ length: 12 }, () => ball({ runsBat: 1 }));
    const s = computeInnings([openers, ...balls.slice(0, 6), secondOver, ...balls.slice(6)], { ...rules, overs: 2 });
    expect(s.isOver).toBe(true);
    expect(s.overReason).toBe("overs");
    expect(s.total).toBe(12);
  });

  it("ends the moment the target is reached", () => {
    seq = 0;
    const s = computeInnings([openers, ball({ runsBat: 4 }), ball({ runsBat: 6 })], rules, 10);
    expect(s.isOver).toBe(true);
    expect(s.overReason).toBe("target");
  });

  it("builds result text for runs, wickets, and ties", () => {
    const names = { first: "Reds", second: "Blues" };
    seq = 0;
    const first = computeInnings([openers, ball({ runsBat: 6 }), ball({ runsBat: 6 })], { ...rules, overs: 1 });
    const firstDone = { ...first, total: 30, isOver: true };
    const chase = (total: number, wickets: number, legalBalls: number) => ({
      ...first,
      total,
      wickets,
      legalBalls,
      isOver: true,
    });
    expect(matchResult(firstDone, chase(20, 1, 6), names, rules).text).toBe("Reds won by 10 runs");
    expect(matchResult(firstDone, chase(31, 1, 9), names, rules).text).toBe("Blues won by 2 wickets (3 balls left)");
    expect(matchResult(firstDone, chase(30, 2, 12), names, rules).text).toBe("Match tied");
  });
});

describe("validateBall", () => {
  const ready = () => {
    seq = 0;
    return computeInnings([openers], rules);
  };

  it("rejects a ball when a new bowler is needed", () => {
    seq = 0;
    const s = computeInnings([openers, ...Array.from({ length: 6 }, () => ball())], rules);
    expect(validateBall(s, { runsBat: 0, extraType: "none", extraRuns: 0 }, rules)).toMatch(/bowler/);
  });

  it("rejects impossible balls", () => {
    const s = ready();
    expect(validateBall(s, { runsBat: 1, extraType: "wide", extraRuns: 2 }, rules)).toMatch(/wide/i);
    expect(validateBall(s, { runsBat: 0, extraType: "wide", extraRuns: 1, wicket: { type: "bowled", dismissed: "a" } }, rules)).toMatch(/wide/i);
    expect(validateBall(s, { runsBat: 0, extraType: "none", extraRuns: 0, wicket: { type: "bowled", dismissed: "zzz" } }, rules)).toMatch(/crease/);
  });

  it("accepts a normal ball", () => {
    expect(validateBall(ready(), { runsBat: 4, extraType: "none", extraRuns: 0 }, rules)).toBeNull();
  });

  it("enforces the max overs per bowler", () => {
    seq = 0;
    const limited: Rules = { ...rules, maxOversPerBowler: 1, overs: 4 };
    const s = computeInnings(
      [openers, ...Array.from({ length: 6 }, () => ball()), { kind: "event", seq: 50, type: "new_bowler", playerId: "x" }],
      limited,
    );
    expect(validateBall(s, { runsBat: 0, extraType: "none", extraRuns: 0 }, limited)).toMatch(/maximum/);
  });
});
