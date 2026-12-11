import { describe, expect, it } from "vitest";
import { overSeries, scoreAtOver, wormPoints } from "./charts";
import { defaultRules, type BallEntry, type BallInput, type Entry, type EventEntry, type Rules } from "./types";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

const rules: Rules = { ...defaultRules, overs: 4, playersPerSide: 4 };

let seq = 0;
const ball = (input: Partial<BallInput> = {}): BallEntry => ({ kind: "ball", seq: ++seq, runsBat: 0, extraType: "none", extraRuns: 0, ...input });
const event = (e: DistributiveOmit<EventEntry, "kind" | "seq">): Entry => ({ kind: "event", seq: ++seq, ...e }) as Entry;

/** Over 1 (Xavi): 4, 1, wide, 6, 0, 2, 0 = 14 runs. Over 2 (Yash): a caught wicket, then 3. */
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
    event({ type: "new_batter", playerId: "c" }),
    ball({ runsBat: 3 }),
  ];
}

describe("overSeries", () => {
  const overs = overSeries(innings(), rules);

  it("groups balls into overs, with a wide counting in the over it was bowled in", () => {
    expect(overs).toHaveLength(2);
    expect(overs[0]).toMatchObject({ over: 1, runs: 14, wickets: 0, balls: 6, inProgress: false, cumRuns: 14, cumBalls: 6 });
    expect(overs[1]).toMatchObject({ over: 2, runs: 3, wickets: 1, balls: 2, inProgress: true, cumRuns: 17, cumWickets: 1, cumBalls: 8 });
  });

  it("gives the cumulative run rate at the end of each over", () => {
    expect(overs[0].runRate).toBe(14);
    expect(overs[1].runRate).toBe(12.75); // 17 runs from 8 balls
  });

  it("is empty before the first ball", () => {
    seq = 0;
    expect(overSeries([event({ type: "openers", striker: "a", nonStriker: "b", bowler: "x" })], rules)).toEqual([]);
  });

  it("does not count a protected free-hit dismissal as a wicket", () => {
    seq = 0;
    const free: Entry[] = [
      event({ type: "openers", striker: "a", nonStriker: "b", bowler: "x" }),
      ball({ extraType: "no_ball", extraRuns: 1 }),
      ball({ wicket: { type: "bowled", dismissed: "a" } }),
    ];
    expect(overSeries(free, rules)[0].wickets).toBe(0);
  });
});

describe("wormPoints", () => {
  const points = wormPoints(innings(), rules);

  it("starts at zero and adds a point for every ball", () => {
    expect(points[0]).toEqual({ x: 0, y: 0, wicket: false });
    expect(points).toHaveLength(1 + 9);
    expect(points.at(-1)).toEqual({ x: 8 / 6, y: 17, wicket: false });
  });

  it("marks the ball a wicket fell on, and a wide does not move the x position", () => {
    expect(points.filter((p) => p.wicket)).toHaveLength(1);
    expect(points[3].x).toBeCloseTo(points[2].x); // the wide
    expect(points[3].y).toBe(points[2].y + 1);
  });
});

describe("scoreAtOver", () => {
  const points = wormPoints(innings(), rules);

  it("reads the score at the end of an over", () => {
    expect(scoreAtOver(points, 1)).toEqual({ runs: 14, wickets: 0 });
    expect(scoreAtOver(points, 0)).toEqual({ runs: 0, wickets: 0 });
  });

  it("is null for an over the innings has not reached", () => {
    expect(scoreAtOver(points, 3)).toBeNull();
  });
});
