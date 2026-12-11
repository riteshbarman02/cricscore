import { describe, expect, it } from "vitest";
import type { LiveSnapshot } from "./live-types";
import { deriveView, diffEvents } from "./live-view";
import type { Entry } from "./scoring/types";

const team = (id: string, name: string, players: string[]) => ({
  id,
  name,
  color: "#2fb8f0",
  logoUrl: null,
  players: players.map((p) => ({ id: p, name: p.toUpperCase(), photoUrl: null })),
});

const base = (innings: LiveSnapshot["innings"], status: LiveSnapshot["status"] = "live", resultText: string | null = null): LiveSnapshot => ({
  code: "TESTCDE2",
  status,
  resultText,
  potmName: null,
  tossText: null,
  ballType: "tennis",
  notes: "",
  settings: { overs: 2, playersPerSide: 4, widePenalty: 1, noBallPenalty: 1, freeHit: true, lastManStands: false, maxOversPerBowler: null },
  teams: [team("t1", "Reds", ["a", "b", "c", "d"]), team("t2", "Blues", ["w", "x", "y", "z"])],
  innings,
});

const openers: Entry = { kind: "event", seq: 1, type: "openers", striker: "a", nonStriker: "b", bowler: "x" };
const ball = (seq: number, runsBat: number): Entry => ({ kind: "ball", seq, runsBat, extraType: "none", extraRuns: 0 });
const first = (entries: Entry[]) => [{ number: 1, battingTeamId: "t1", bowlingTeamId: "t2", target: null, entries }];

describe("deriveView", () => {
  it("computes each innings and finds the current one", () => {
    const view = deriveView(base(first([openers, ball(2, 4), ball(3, 6)])));
    expect(view.current?.state.total).toBe(10);
    expect(view.current?.battingTeam.name).toBe("Reds");
    expect(view.names.a).toBe("A");
  });

  it("has no current innings before the openers are chosen", () => {
    expect(deriveView(base(first([]))).current).toBeNull();
    expect(deriveView(base([])).current).toBeNull();
  });
});

describe("diffEvents", () => {
  it("plays only the new ball, not the history", () => {
    const before = base(first([openers, ball(2, 1)]));
    const after = base(first([openers, ball(2, 1), ball(3, 4)]));
    expect(diffEvents(before, after).map((e) => e.kind)).toEqual(["four"]);
    expect(diffEvents(after, after)).toEqual([]);
  });

  it("treats a different ball recorded after an undo as new", () => {
    const before = base(first([openers, ball(2, 1), ball(3, 0)]));
    const after = base(first([openers, ball(2, 1), ball(3, 6)]));
    expect(diffEvents(before, after).map((e) => e.kind)).toEqual(["six"]);
  });

  it("announces the innings break and the result when the status changes", () => {
    const entries = [openers, ball(2, 6)];
    const brk = diffEvents(base(first(entries), "live"), base(first(entries), "innings_break"));
    expect(brk).toEqual([expect.objectContaining({ kind: "innings", title: "Reds 6/0", subtitle: "Blues need 7 to win" })]);
    const done = diffEvents(base(first(entries), "live"), base(first(entries), "completed", "Reds won by 5 runs"));
    expect(done).toEqual([expect.objectContaining({ kind: "result", title: "Reds won by 5 runs" })]);
  });
});
