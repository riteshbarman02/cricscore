import { dismissalText } from "./scorecard";
import { replay, type ReplayStep } from "./replay";
import type { BallEntry, Entry, Rules } from "./types";

type Names = Record<string, string>;

export type LiveEventKind = "four" | "six" | "wicket" | "wide" | "no_ball" | "fifty" | "hundred" | "over" | "innings" | "result";

export type LiveEvent = {
  id: string;
  kind: LiveEventKind;
  title: string;
  subtitle?: string;
};

/**
 * Identifies one delivery by its content as well as its number, so that after an undo a
 * different ball recorded with the same number counts as new and plays its animation.
 */
export function ballKey(inningsNumber: number, ball: BallEntry): string {
  const w = ball.wicket ? `${ball.wicket.type}:${ball.wicket.dismissed}` : "-";
  return `${inningsNumber}:${ball.seq}:${ball.runsBat}:${ball.extraType}:${ball.extraRuns}:${w}`;
}

const MILESTONES = [
  { at: 100, kind: "hundred" as const, title: "HUNDRED" },
  { at: 50, kind: "fifty" as const, title: "FIFTY" },
];

/** Events for every ball of an innings, keyed by ballKey, in the order they should play. */
export function eventsForInnings(
  inningsNumber: number,
  entries: Entry[],
  rules: Rules,
  target: number | null,
  names: Names,
): Map<string, LiveEvent[]> {
  const steps = replay(entries, rules, target);
  const who = (id: string | null | undefined) => (id ? (names[id] ?? "Someone") : "Someone");
  const result = new Map<string, LiveEvent[]>();

  // total and wickets at the moment each legal-ball count was first reached, for over summaries
  const reached = new Map<number, { total: number; wickets: number }>([[0, { total: 0, wickets: 0 }]]);
  for (const step of steps) {
    if (!reached.has(step.after.legalBalls)) reached.set(step.after.legalBalls, { total: step.after.total, wickets: step.after.wickets });
  }

  for (const step of steps) {
    const key = ballKey(inningsNumber, step.ball);
    result.set(key, eventsForStep(inningsNumber, step, reached, who, rules));
  }
  return result;
}

function eventsForStep(
  inningsNumber: number,
  step: ReplayStep,
  reached: Map<number, { total: number; wickets: number }>,
  who: (id: string | null | undefined) => string,
  rules: Rules,
): LiveEvent[] {
  const { ball, before, after } = step;
  const id = (part: string) => `${inningsNumber}:${ball.seq}:${part}`;
  const events: LiveEvent[] = [];
  const hitsBoundary = ball.extraType === "none" || ball.extraType === "no_ball";

  if (step.wicketFell && ball.wicket) {
    const out = ball.wicket.dismissed;
    const how = dismissalText(ball.wicket.type, who(before.bowler), ball.wicket.fielder ? who(ball.wicket.fielder) : undefined);
    events.push({ id: id("wicket"), kind: "wicket", title: "OUT!", subtitle: `${who(out)}  ${how}` });
  } else if (hitsBoundary && ball.runsBat === 6) {
    events.push({ id: id("six"), kind: "six", title: "SIX", subtitle: who(before.striker) });
  } else if (hitsBoundary && ball.runsBat === 4) {
    events.push({ id: id("four"), kind: "four", title: "FOUR", subtitle: who(before.striker) });
  } else if (ball.extraType === "wide") {
    events.push({ id: id("wide"), kind: "wide", title: "WIDE" });
  } else if (ball.extraType === "no_ball") {
    events.push({ id: id("no_ball"), kind: "no_ball", title: "NO BALL", subtitle: after.isFreeHit ? "Free hit next" : undefined });
  }

  // batter milestones
  const striker = before.striker;
  if (striker && ball.runsBat > 0) {
    const was = before.batting.find((b) => b.playerId === striker)?.runs ?? 0;
    const now = after.batting.find((b) => b.playerId === striker)?.runs ?? 0;
    const milestone = MILESTONES.find((m) => was < m.at && now >= m.at);
    if (milestone) {
      events.push({ id: id(milestone.kind), kind: milestone.kind, title: milestone.title, subtitle: `${who(striker)}  ${now}` });
    }
  }

  // end of an over (not the final one, which the result or innings break covers)
  const legal = after.legalBalls > before.legalBalls;
  if (legal && after.legalBalls % 6 === 0 && after.legalBalls < rules.overs * 6 && !after.isOver) {
    const over = after.legalBalls / 6;
    const start = reached.get(after.legalBalls - 6) ?? { total: 0, wickets: 0 };
    const end = reached.get(after.legalBalls) ?? { total: after.total, wickets: after.wickets };
    const runs = end.total - start.total;
    const wickets = end.wickets - start.wickets;
    events.push({
      id: id("over"),
      kind: "over",
      title: `END OF OVER ${over}`,
      subtitle: `${runs} run${runs === 1 ? "" : "s"}${wickets ? ` · ${wickets} wicket${wickets === 1 ? "" : "s"}` : ""}  ·  ${after.total}/${after.wickets}`,
    });
  }

  return events;
}
