import type { LiveSnapshot, LiveTeam } from "@/lib/live-types";
import { computeInnings } from "@/lib/scoring/engine";
import { ballKey, eventsForInnings, type LiveEvent } from "@/lib/scoring/live-events";
import { rulesFor } from "@/lib/scoring/match-rules";
import type { Entry, InningsState, Rules } from "@/lib/scoring/types";

export type DerivedInnings = {
  number: number;
  battingTeam: LiveTeam;
  bowlingTeam: LiveTeam;
  target: number | null;
  rules: Rules;
  state: InningsState;
  entries: Entry[];
  hasOpeners: boolean;
};

export type DerivedView = {
  innings: DerivedInnings[];
  /** The innings being played now (or the last one played). Null before the match has started. */
  current: DerivedInnings | null;
  names: Record<string, string>;
  /** Player picture addresses by player id (null where none was uploaded). */
  photos: Record<string, string | null>;
};

/** Works out each innings' score and state from the raw balls. Runs in the browser on every update. */
export function deriveView(snapshot: LiveSnapshot): DerivedView {
  const teams = new Map(snapshot.teams.map((team) => [team.id, team]));
  const names: Record<string, string> = {};
  const photos: Record<string, string | null> = {};
  for (const team of snapshot.teams) {
    for (const player of team.players) {
      names[player.id] = player.name;
      photos[player.id] = player.photoUrl;
    }
  }

  const innings: DerivedInnings[] = snapshot.innings.flatMap((i) => {
    const battingTeam = teams.get(i.battingTeamId);
    const bowlingTeam = teams.get(i.bowlingTeamId);
    if (!battingTeam || !bowlingTeam) return [];
    const rules = rulesFor(snapshot.settings, battingTeam.players.length);
    return [
      {
        number: i.number,
        battingTeam,
        bowlingTeam,
        target: i.target,
        rules,
        state: computeInnings(i.entries, rules, i.target),
        entries: i.entries,
        hasOpeners: i.entries.some((e) => e.kind === "event" && e.type === "openers"),
      },
    ];
  });

  const started = innings.filter((i) => i.hasOpeners);
  return { innings, current: started[started.length - 1] ?? null, names, photos };
}

/**
 * The animations an update should play: one set for each ball that is new compared with the
 * previous snapshot, plus the innings break and the result when the match status changes.
 */
export function diffEvents(previous: LiveSnapshot, next: LiveSnapshot): LiveEvent[] {
  const before = deriveView(previous);
  const after = deriveView(next);

  const seen = new Set<string>();
  for (const innings of before.innings) {
    for (const entry of innings.entries) if (entry.kind === "ball") seen.add(ballKey(innings.number, entry));
  }

  const events: LiveEvent[] = [];
  for (const innings of after.innings) {
    const byBall = eventsForInnings(innings.number, innings.entries, innings.rules, innings.target, after.names);
    for (const [key, list] of byBall) if (!seen.has(key)) events.push(...list);
  }

  if (previous.status !== next.status) {
    const first = after.innings[0];
    if (next.status === "completed") {
      events.push({ id: `result:${next.resultText}`, kind: "result", title: next.resultText ?? "Match complete" });
    } else if (next.status === "innings_break" && first) {
      events.push({
        id: "innings-break",
        kind: "innings",
        title: `${first.battingTeam.name} ${first.state.total}/${first.state.wickets}`,
        subtitle: `${first.bowlingTeam.name} need ${first.state.total + 1} to win`,
      });
    }
  }
  return events;
}
