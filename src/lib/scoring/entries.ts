import type { BallEntry, Entry, EventEntry, ExtraType, WicketType } from "./types";

export type BallRow = {
  seq: number;
  runs_bat: number;
  extra_type: ExtraType;
  extra_runs: number;
  wicket_type: WicketType | null;
  dismissed_player_id: string | null;
  fielder_id: string | null;
};

export type EventRow = {
  seq: number;
  type: "openers" | "new_batter" | "new_bowler" | "swap_strike" | "innings_end";
  payload: Record<string, unknown> | null;
};

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Turns stored `balls` and `match_events` rows into the ordered entries the scoring engine reads. */
export function rowsToEntries(balls: BallRow[], events: EventRow[]): Entry[] {
  const ballEntries: BallEntry[] = balls.map((row) => ({
    kind: "ball",
    seq: row.seq,
    runsBat: row.runs_bat,
    extraType: row.extra_type,
    extraRuns: row.extra_runs,
    ...(row.wicket_type && row.dismissed_player_id
      ? {
          wicket: {
            type: row.wicket_type,
            dismissed: row.dismissed_player_id,
            ...(row.fielder_id ? { fielder: row.fielder_id } : {}),
          },
        }
      : {}),
  }));

  const eventEntries: EventEntry[] = events.map((row) => {
    const payload = row.payload ?? {};
    switch (row.type) {
      case "openers":
        return {
          kind: "event",
          seq: row.seq,
          type: "openers",
          striker: text(payload.striker),
          nonStriker: text(payload.nonStriker),
          bowler: text(payload.bowler),
        };
      case "new_batter":
      case "new_bowler":
        return { kind: "event", seq: row.seq, type: row.type, playerId: text(payload.playerId) };
      default:
        return { kind: "event", seq: row.seq, type: row.type };
    }
  });

  return [...ballEntries, ...eventEntries].sort((a, b) => a.seq - b.seq);
}

export const nextSeq = (entries: Entry[]) => entries.reduce((max, entry) => Math.max(max, entry.seq), 0) + 1;

/** The newest entry that undo may remove: anything except the opening setup. */
export function lastUndoable(entries: Entry[]): Entry | null {
  const last = [...entries].sort((a, b) => b.seq - a.seq)[0];
  if (!last) return null;
  if (last.kind === "event" && last.type === "openers") return null;
  return last;
}
