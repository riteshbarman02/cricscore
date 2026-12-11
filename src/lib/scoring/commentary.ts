import { ballLabel, replay, type ReplayStep } from "./replay";
import type { ChipKind, Entry, Rules } from "./types";

type Names = Record<string, string>;

export type CommentaryLine = {
  seq: number;
  label: string;
  text: string;
  kind: ChipKind;
  /** Runs added to the total by this ball, extras included. */
  runs: number;
};

const dot = ["no run", "defended back to the bowler", "left alone outside off", "beaten, nothing doing", "blocked, no run"];
const single = ["takes a single", "pushed into the gap for one", "works it away for a quick single", "nudges it for one"];
const two = ["comes back for the second", "finds the gap, two runs", "good running, they get two"];
const three = ["races, they run three", "three runs, superb running"];
const four = ["FOUR! cracked through the gap", "FOUR! races away to the boundary", "FOUR! timed beautifully", "FOUR! no stopping that"];
const six = ["SIX! launched over the ropes", "SIX! clean strike, gone", "SIX! that's out of here", "SIX! right off the middle"];

const pick = (list: string[], seq: number) => list[seq % list.length];

function describe(step: ReplayStep, names: Names, seq: number): { text: string; kind: ChipKind } {
  const { ball, before } = step;
  const who = (id: string | null | undefined) => (id ? (names[id] ?? "Someone") : "Someone");
  const bowler = who(before.bowler);
  const striker = who(before.striker);
  const head = `${bowler} to ${striker}`;

  if (step.wicketFell && ball.wicket) {
    const fielder = ball.wicket.fielder ? who(ball.wicket.fielder) : null;
    const out = who(ball.wicket.dismissed);
    const how: Record<string, string> = {
      bowled: `BOWLED! ${out}'s stumps are shattered`,
      caught: `OUT! ${out} is caught${fielder ? ` by ${fielder}` : ""}`,
      caught_bowled: `OUT! ${out} is caught and bowled`,
      lbw: `OUT! ${out} is plumb in front, lbw`,
      stumped: `OUT! ${out} is stumped${fielder ? ` by ${fielder}` : ""}`,
      hit_wicket: `OUT! ${out} hits the stumps, hit wicket`,
      run_out: `RUN OUT! ${out} is short of the crease${fielder ? `, ${fielder} with the throw` : ""}`,
      obstructing: `OUT! ${out} for obstructing the field`,
    };
    return { text: `${head}, ${how[ball.wicket.type] ?? `${out} is out`}`, kind: "wicket" };
  }

  switch (ball.extraType) {
    case "wide":
      return { text: `${head}, wide${ball.extraRuns > 1 ? `, ${ball.extraRuns} runs` : ""}`, kind: "wide" };
    case "no_ball": {
      const bat = ball.runsBat > 0 ? `, ${ball.runsBat} off the bat` : "";
      return { text: `${head}, NO BALL${bat}${step.after.isFreeHit ? ". Free hit next" : ""}`, kind: "no_ball" };
    }
    case "bye":
      return { text: `${head}, ${ball.extraRuns} bye${ball.extraRuns > 1 ? "s" : ""}`, kind: "bye" };
    case "leg_bye":
      return { text: `${head}, ${ball.extraRuns} leg bye${ball.extraRuns > 1 ? "s" : ""}`, kind: "leg_bye" };
    case "penalty":
      return { text: `${bowler}, ${ball.extraRuns} penalty runs awarded`, kind: "run" };
    default:
      break;
  }

  const runs = ball.runsBat;
  if (runs === 0) return { text: `${head}, ${pick(dot, seq)}`, kind: "dot" };
  if (runs === 1) return { text: `${head}, ${pick(single, seq)}`, kind: "run" };
  if (runs === 2) return { text: `${head}, ${pick(two, seq)}`, kind: "run" };
  if (runs === 3) return { text: `${head}, ${pick(three, seq)}`, kind: "run" };
  if (runs === 4) return { text: `${head}, ${pick(four, seq)}`, kind: "four" };
  if (runs === 6) return { text: `${head}, ${pick(six, seq)}`, kind: "six" };
  return { text: `${head}, ${runs} runs`, kind: "run" };
}

/** Ball-by-ball commentary for one innings, newest first. */
export function buildCommentary(input: { entries: Entry[]; rules: Rules; target: number | null; names: Names }): CommentaryLine[] {
  return replay(input.entries, input.rules, input.target)
    .map((step) => {
      const { text, kind } = describe(step, input.names, step.ball.seq);
      return {
        seq: step.ball.seq,
        label: ballLabel(step.before),
        text,
        kind,
        runs: step.after.total - step.before.total,
      };
    })
    .reverse();
}
