import { describe, expect, it } from "vitest";
import type { LiveSnapshot } from "./live-types";
import { buildResultCard } from "./result-card";
import type { Entry } from "./scoring/types";

const team = (id: string, name: string, color: string, players: string[]) => ({ id, name, color, logoUrl: null, players: players.map((p) => ({ id: p, name: p.toUpperCase(), photoUrl: null })) });

const base = (innings: LiveSnapshot["innings"], status: LiveSnapshot["status"] = "completed", extra: Partial<LiveSnapshot> = {}): LiveSnapshot => ({
  code: "TESTCDE2",
  status,
  resultText: null,
  potmName: null,
  tossText: "Reds won the toss and chose to bat first.",
  ballType: "tennis",
  notes: "",
  settings: { overs: 2, playersPerSide: 4, widePenalty: 1, noBallPenalty: 1, freeHit: true, lastManStands: false, maxOversPerBowler: null },
  teams: [team("t1", "Reds", "#2fb8f0", ["a", "b", "c", "d"]), team("t2", "Blues", "#f6b04a", ["w", "x", "y", "z"])],
  innings,
  ...extra,
});

const ev = (seq: number, e: Record<string, string>): Entry => ({ kind: "event", seq, ...e }) as Entry;
const ball = (seq: number, runsBat: number, wicket?: { type: "caught" | "bowled"; dismissed: string; fielder?: string }): Entry => ({
  kind: "ball",
  seq,
  runsBat,
  extraType: "none",
  extraRuns: 0,
  ...(wicket ? { wicket } : {}),
});

/** Reds: a hits 4, 6, 1 then b is caught; c scores 1. = 12/1. Blues (w, x) chase 13 with 6, 6, 1. */
const reds: Entry[] = [
  ev(1, { type: "openers", striker: "a", nonStriker: "b", bowler: "w" }),
  ball(2, 4),
  ball(3, 6),
  ball(4, 1),
  ball(5, 0, { type: "caught", dismissed: "b", fielder: "x" }),
  ev(6, { type: "new_batter", playerId: "c" }),
  ball(7, 0),
  ball(8, 1),
  ev(9, { type: "innings_end" }),
];
const blues: Entry[] = [ev(1, { type: "openers", striker: "w", nonStriker: "x", bowler: "a" }), ball(2, 6), ball(3, 6), ball(4, 1)];

const done = base(
  [
    { number: 1, battingTeamId: "t1", bowlingTeamId: "t2", target: null, entries: reds },
    { number: 2, battingTeamId: "t2", bowlingTeamId: "t1", target: 13, entries: blues },
  ],
  "completed",
  { resultText: "Blues won by 3 wickets (9 balls left)", potmName: "W" },
);

describe("buildResultCard", () => {
  it("shows both scores and the result for a finished match", () => {
    const card = buildResultCard(done);
    expect(card).toMatchObject({ status: "result", statusLabel: "Final", headline: "Blues won by 3 wickets (9 balls left)", potm: "W", kicker: "Cricket Champs · 2 overs" });
    expect(card.teams[0]).toMatchObject({ name: "Reds", score: "12/1", overs: "1.0" });
    expect(card.teams[1]).toMatchObject({ name: "Blues", score: "13/0", overs: "0.3" });
  });

  it("lists each side's best two batters, best first", () => {
    const [redsCard, bluesCard] = buildResultCard(done).teams;
    expect(redsCard.batters).toEqual(["A 11* (3)", "C 1* (2)"]);
    expect(bluesCard.batters).toEqual(["W 13* (3)"]);
  });

  it("lists each side's best bowlers from the other team's innings, wickets first", () => {
    const [redsCard, bluesCard] = buildResultCard(done).teams;
    // Reds bowled in the second innings (A), Blues bowled in the first (W, who took the wicket)
    expect(bluesCard.bowlers[0]).toBe("W 1/12 (1.0)");
    expect(redsCard.bowlers[0]).toBe("A 0/13 (0.3)");
  });

  it("describes a match in play, with the chase still to do", () => {
    const live = base(
      [
        { number: 1, battingTeamId: "t1", bowlingTeamId: "t2", target: null, entries: reds },
        { number: 2, battingTeamId: "t2", bowlingTeamId: "t1", target: 13, entries: blues.slice(0, 3) },
      ],
      "live",
    );
    const card = buildResultCard(live);
    expect(card.status).toBe("live");
    expect(card.headline).toBe("Blues 12/0 (0.2 ov). Need 1 from 10 balls");
  });

  it("covers the innings break, a match that has not started, and an abandoned one", () => {
    const first = [{ number: 1, battingTeamId: "t1", bowlingTeamId: "t2", target: null, entries: reds }];
    expect(buildResultCard(base(first, "innings_break")).headline).toBe("Blues need 13 to win");
    const upcoming = buildResultCard(base([], "scheduled"));
    expect(upcoming).toMatchObject({ status: "upcoming", statusLabel: "Upcoming", headline: "Reds won the toss and chose to bat first." });
    expect(upcoming.teams[0]).toMatchObject({ score: null, batters: [], bowlers: [] });
    expect(buildResultCard(base([], "abandoned")).headline).toBe("Match abandoned");
  });
});
