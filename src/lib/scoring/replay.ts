import { computeInnings } from "./engine";
import type { BallEntry, Entry, InningsState, Rules } from "./types";

export type ReplayStep = {
  ball: BallEntry;
  /** Innings state just before this ball. Tells you who was bowling, who was on strike, and the ball number. */
  before: InningsState;
  /** Innings state just after it. */
  after: InningsState;
  /** True when a wicket actually fell (a bowled on a free hit does not count). */
  wicketFell: boolean;
};

/**
 * Plays an innings back ball by ball. It recomputes from scratch at each ball, which is plenty fast
 * for the few dozen balls in a turf match and keeps this code simple and obviously correct.
 */
export function replay(entries: Entry[], rules: Rules, target: number | null = null): ReplayStep[] {
  const sorted = [...entries].sort((a, b) => a.seq - b.seq);
  const steps: ReplayStep[] = [];
  let before = computeInnings([], rules, target);
  for (let i = 0; i < sorted.length; i++) {
    const entry = sorted[i];
    const after = computeInnings(sorted.slice(0, i + 1), rules, target);
    if (entry.kind === "ball") {
      steps.push({ ball: entry, before, after, wicketFell: after.wickets > before.wickets });
    }
    before = after;
  }
  return steps;
}

/** "3.2" style ball label: the legal ball number this delivery occupies. */
export function ballLabel(before: InningsState): string {
  const legal = before.legalBalls;
  return `${Math.floor(legal / 6)}.${(legal % 6) + 1}`;
}
