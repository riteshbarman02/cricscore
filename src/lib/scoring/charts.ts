import { replay } from "./replay";
import type { Entry, Rules } from "./types";

export type OverPoint = {
  /** 1-based over number. */
  over: number;
  runs: number;
  wickets: number;
  /** Legal balls bowled in this over so far. Under 6 means the over is still in progress. */
  balls: number;
  inProgress: boolean;
  cumRuns: number;
  cumWickets: number;
  cumBalls: number;
  /** Cumulative run rate (runs per over) at the end of this over, or null before a legal ball. */
  runRate: number | null;
};

/**
 * Runs, wickets and run rate for each over. A wide or no-ball counts in the over it was bowled in,
 * so an over can hold more than six deliveries but never more than six legal balls.
 */
export function overSeries(entries: Entry[], rules: Rules, target: number | null = null): OverPoint[] {
  const byOver = new Map<number, OverPoint>();

  for (const step of replay(entries, rules, target)) {
    const over = Math.floor(step.before.legalBalls / 6) + 1;
    const existing = byOver.get(over) ?? {
      over,
      runs: 0,
      wickets: 0,
      balls: 0,
      inProgress: true,
      cumRuns: 0,
      cumWickets: 0,
      cumBalls: 0,
      runRate: null,
    };
    existing.runs += step.after.total - step.before.total;
    if (step.wicketFell) existing.wickets += 1;
    existing.balls = step.after.legalBalls - (over - 1) * 6;
    existing.cumRuns = step.after.total;
    existing.cumWickets = step.after.wickets;
    existing.cumBalls = step.after.legalBalls;
    existing.inProgress = existing.balls < 6;
    existing.runRate = step.after.legalBalls > 0 ? Number(((step.after.total * 6) / step.after.legalBalls).toFixed(2)) : null;
    byOver.set(over, existing);
  }

  return [...byOver.values()].sort((a, b) => a.over - b.over);
}

export type WormPoint = {
  /** Overs completed (4.5 means 4 overs and 3 balls). */
  x: number;
  y: number;
  wicket: boolean;
};

/** Cumulative score after every ball, starting from 0 at the start of the innings. */
export function wormPoints(entries: Entry[], rules: Rules, target: number | null = null): WormPoint[] {
  const points: WormPoint[] = [{ x: 0, y: 0, wicket: false }];
  for (const step of replay(entries, rules, target)) {
    points.push({ x: step.after.legalBalls / 6, y: step.after.total, wicket: step.wicketFell });
  }
  return points;
}

/** The score at a given number of completed overs: the last point at or before it. */
export function scoreAtOver(points: WormPoint[], over: number): { runs: number; wickets: number } | null {
  const reached = points.filter((p) => p.x <= over + 1e-9);
  if (reached.length === 0) return null;
  const last = reached[reached.length - 1];
  // the innings did not reach this over yet
  if (points[points.length - 1].x + 1e-9 < over) return null;
  return { runs: last.y, wickets: reached.filter((p) => p.wicket).length };
}
