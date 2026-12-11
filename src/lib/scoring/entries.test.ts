import { describe, expect, it } from "vitest";
import { lastUndoable, nextSeq, rowsToEntries, type BallRow, type EventRow } from "./entries";

const ball = (seq: number, extra: Partial<BallRow> = {}): BallRow => ({
  seq,
  runs_bat: 0,
  extra_type: "none",
  extra_runs: 0,
  wicket_type: null,
  dismissed_player_id: null,
  fielder_id: null,
  ...extra,
});

const openers: EventRow = { seq: 1, type: "openers", payload: { striker: "a", nonStriker: "b", bowler: "x" } };

describe("rowsToEntries", () => {
  it("merges balls and events in seq order", () => {
    const entries = rowsToEntries([ball(3), ball(2, { runs_bat: 4 })], [openers, { seq: 4, type: "new_bowler", payload: { playerId: "y" } }]);
    expect(entries.map((e) => e.seq)).toEqual([1, 2, 3, 4]);
    expect(entries[0]).toEqual({ kind: "event", seq: 1, type: "openers", striker: "a", nonStriker: "b", bowler: "x" });
    expect(entries[1]).toMatchObject({ kind: "ball", runsBat: 4 });
    expect(entries[3]).toEqual({ kind: "event", seq: 4, type: "new_bowler", playerId: "y" });
  });

  it("only builds a wicket when both the type and the dismissed batter are stored", () => {
    const [withWicket, without] = rowsToEntries(
      [
        ball(1, { wicket_type: "caught", dismissed_player_id: "a", fielder_id: "z" }),
        ball(2, { wicket_type: "bowled", dismissed_player_id: null }),
      ],
      [],
    );
    expect(withWicket).toMatchObject({ wicket: { type: "caught", dismissed: "a", fielder: "z" } });
    expect(without).not.toHaveProperty("wicket");
  });

  it("handles events without a payload", () => {
    const [swap] = rowsToEntries([], [{ seq: 1, type: "swap_strike", payload: null }]);
    expect(swap).toEqual({ kind: "event", seq: 1, type: "swap_strike" });
  });
});

describe("nextSeq and lastUndoable", () => {
  it("starts at 1 and continues after the highest seq of either kind", () => {
    expect(nextSeq([])).toBe(1);
    expect(nextSeq(rowsToEntries([ball(5)], [openers]))).toBe(6);
  });

  it("never offers the openers for undo, but does offer the latest ball or event", () => {
    expect(lastUndoable(rowsToEntries([], [openers]))).toBeNull();
    expect(lastUndoable([])).toBeNull();
    const entries = rowsToEntries([ball(2)], [openers, { seq: 3, type: "new_batter", payload: { playerId: "c" } }]);
    expect(lastUndoable(entries)).toMatchObject({ seq: 3, type: "new_batter" });
  });
});
