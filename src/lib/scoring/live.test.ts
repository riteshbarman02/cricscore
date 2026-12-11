import { describe, expect, it } from "vitest";
import { buildCommentary } from "./commentary";
import { ballKey, eventsForInnings } from "./live-events";
import { buildReport, dismissalText } from "./scorecard";
import { defaultRules, type BallEntry, type BallInput, type Entry, type EventEntry, type Rules } from "./types";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

const rules: Rules = { ...defaultRules, overs: 2, playersPerSide: 4 };
const names = { a: "Asha", b: "Bilal", c: "Chirag", d: "Dev", x: "Xavi", y: "Yash", z: "Zoya" };

let seq = 0;
const ball = (input: Partial<BallInput> = {}): BallEntry => ({
  kind: "ball",
  seq: ++seq,
  runsBat: 0,
  extraType: "none",
  extraRuns: 0,
  ...input,
});
const event = (e: DistributiveOmit<EventEntry, "kind" | "seq">): Entry => ({ kind: "event", seq: ++seq, ...e }) as Entry;

/** Over 1 by Xavi: 4, 1, wide, 6, 0, 2, 0 (14 runs). Then Yash bowls and Zoya catches Asha. */
function innings(): Entry[] {
  seq = 0;
  return [
    event({ type: "openers", striker: "a", nonStriker: "b", bowler: "x" }),
    ball({ runsBat: 4 }),
    ball({ runsBat: 1 }),
    ball({ extraType: "wide", extraRuns: 1 }),
    ball({ runsBat: 6 }),
    ball({ runsBat: 0 }),
    ball({ runsBat: 2 }),
    ball({ runsBat: 0 }),
    event({ type: "new_bowler", playerId: "y" }),
    ball({ wicket: { type: "caught", dismissed: "a", fielder: "z" } }),
  ];
}

describe("buildReport", () => {
  const report = buildReport({ entries: innings(), rules, target: null, names, squad: ["a", "b", "c", "d"] });

  it("totals and extras", () => {
    expect(report).toMatchObject({ total: 14, wickets: 1, overs: "1.1" });
    expect(report.extras).toEqual({ wide: 1, no_ball: 0, bye: 0, leg_bye: 0, penalty: 0, total: 1 });
  });

  it("batting rows say how each batter was out and give strike rates", () => {
    const [asha, bilal] = report.batting;
    expect(asha).toMatchObject({ name: "Asha", runs: 5, balls: 3, fours: 1, notOut: false, howOut: "c Zoya b Yash" });
    expect(bilal).toMatchObject({ name: "Bilal", runs: 8, balls: 4, sixes: 1, notOut: true, howOut: "not out", strikeRate: 200 });
    expect(report.didNotBat).toEqual(["Chirag", "Dev"]);
  });

  it("bowling rows with overs and economy", () => {
    const xavi = report.bowling.find((b) => b.name === "Xavi");
    const yash = report.bowling.find((b) => b.name === "Yash");
    expect(xavi).toMatchObject({ overs: "1.0", runs: 14, wickets: 0, wides: 1, economy: 14 });
    expect(yash).toMatchObject({ overs: "0.1", wickets: 1 });
  });

  it("fall of wickets", () => {
    expect(report.fallOfWickets).toEqual([{ wicketNo: 1, score: 14, name: "Asha", overs: "1.1" }]);
  });
});

describe("dismissalText", () => {
  it("covers the common dismissals", () => {
    expect(dismissalText("bowled", "Xavi")).toBe("b Xavi");
    expect(dismissalText("lbw", "Xavi")).toBe("lbw b Xavi");
    expect(dismissalText("caught_bowled", "Xavi")).toBe("c & b Xavi");
    expect(dismissalText("stumped", "Xavi", "Zoya")).toBe("st Zoya b Xavi");
    expect(dismissalText("run_out", "Xavi", "Zoya")).toBe("run out (Zoya)");
    expect(dismissalText("run_out", "Xavi")).toBe("run out");
  });
});

describe("buildCommentary", () => {
  const lines = buildCommentary({ entries: innings(), rules, target: null, names });

  it("lists every ball, newest first, with the over.ball label", () => {
    expect(lines).toHaveLength(8);
    expect(lines[0]).toMatchObject({ label: "1.1", kind: "wicket" });
    expect(lines[0].text).toContain("Yash to Asha");
    expect(lines[0].text).toContain("caught by Zoya");
    expect(lines[lines.length - 1]).toMatchObject({ label: "0.1", kind: "four", runs: 4 });
  });

  it("describes extras and credits the runs of each ball", () => {
    const wide = lines.find((l) => l.kind === "wide");
    expect(wide?.text).toBe("Xavi to Bilal, wide");
    expect(wide?.runs).toBe(1);
    expect(lines.find((l) => l.kind === "six")?.text).toContain("Xavi to Bilal, SIX!");
  });
});

describe("eventsForInnings", () => {
  const entries = innings();
  const events = eventsForInnings(1, entries, rules, null, names);
  const byKind = (kind: string) => [...events.values()].flat().filter((e) => e.kind === kind);

  it("makes a FOUR, a SIX, a WIDE and an OUT", () => {
    expect(byKind("four")).toHaveLength(1);
    expect(byKind("four")[0]).toMatchObject({ title: "FOUR", subtitle: "Asha" });
    expect(byKind("six")[0]).toMatchObject({ title: "SIX", subtitle: "Bilal" });
    expect(byKind("wide")).toHaveLength(1);
    expect(byKind("wicket")[0]).toMatchObject({ title: "OUT!", subtitle: "Asha  c Zoya b Yash" });
  });

  it("adds an end-of-over summary after the sixth legal ball", () => {
    const over = byKind("over");
    expect(over).toHaveLength(1);
    expect(over[0].title).toBe("END OF OVER 1");
    expect(over[0].subtitle).toBe("14 runs  ·  14/0");
  });

  it("keys balls by content, so a different ball with the same number counts as new", () => {
    const original = entries.filter((e): e is BallEntry => e.kind === "ball")[0];
    expect(ballKey(1, original)).not.toBe(ballKey(1, { ...original, runsBat: 6 }));
    expect(ballKey(1, original)).not.toBe(ballKey(2, original));
  });

  it("does not turn a protected free-hit dismissal into a wicket animation", () => {
    seq = 0;
    const free: Entry[] = [
      event({ type: "openers", striker: "a", nonStriker: "b", bowler: "x" }),
      ball({ extraType: "no_ball", extraRuns: 1 }),
      ball({ wicket: { type: "bowled", dismissed: "a" } }),
    ];
    const all = [...eventsForInnings(1, free, rules, null, names).values()].flat();
    expect(all.some((e) => e.kind === "wicket")).toBe(false);
    expect(all.find((e) => e.kind === "no_ball")?.subtitle).toBe("Free hit next");
  });

  it("announces a batter passing fifty", () => {
    seq = 0;
    const long: Rules = { ...rules, overs: 20 };
    const entries50: Entry[] = [event({ type: "openers", striker: "a", nonStriker: "b", bowler: "x" })];
    for (let i = 0; i < 6; i++) entries50.push(ball({ runsBat: 6 }));
    entries50.push(event({ type: "new_bowler", playerId: "y" }));
    entries50.push(ball({ runsBat: 1 })); // Bilal takes a single, Asha back on strike
    for (let i = 0; i < 3; i++) entries50.push(ball({ runsBat: 6 }));
    const fifty = [...eventsForInnings(1, entries50, long, null, names).values()].flat().filter((e) => e.kind === "fifty");
    expect(fifty).toHaveLength(1);
    expect(fifty[0]).toMatchObject({ title: "FIFTY", subtitle: "Asha  54" });
  });
});
