import { computeInnings, formatOvers } from "./engine";
import { replay } from "./replay";
import type { Entry, Rules, WicketType } from "./types";

type Names = Record<string, string>;

export type BattingRow = {
  playerId: string;
  name: string;
  howOut: string;
  notOut: boolean;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
};

export type BowlingRow = {
  playerId: string;
  name: string;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
};

export type InningsReport = {
  total: number;
  wickets: number;
  overs: string;
  extras: { wide: number; no_ball: number; bye: number; leg_bye: number; penalty: number; total: number };
  batting: BattingRow[];
  didNotBat: string[];
  bowling: BowlingRow[];
  fallOfWickets: { wicketNo: number; score: number; name: string; overs: string }[];
};

const name = (names: Names, id: string | null | undefined) => (id ? (names[id] ?? "Unknown") : "Unknown");

/** Scorecard wording for how a batter was dismissed. */
export function dismissalText(type: WicketType, bowler: string, fielder?: string): string {
  switch (type) {
    case "bowled":
      return `b ${bowler}`;
    case "caught":
      return `c ${fielder ?? "sub"} b ${bowler}`;
    case "caught_bowled":
      return `c & b ${bowler}`;
    case "lbw":
      return `lbw b ${bowler}`;
    case "stumped":
      return `st ${fielder ?? "keeper"} b ${bowler}`;
    case "hit_wicket":
      return `hit wicket b ${bowler}`;
    case "run_out":
      return fielder ? `run out (${fielder})` : "run out";
    case "obstructing":
      return "obstructing the field";
    case "timed_out":
      return "timed out";
    default:
      return "out";
  }
}

type ReportInput = {
  entries: Entry[];
  rules: Rules;
  target: number | null;
  names: Names;
  /** Everyone in the batting team, so the report can list who did not bat. */
  squad: string[];
};

export function buildReport({ entries, rules, target, names, squad }: ReportInput): InningsReport {
  const state = computeInnings(entries, rules, target);

  // Who got each batter out comes from replaying the balls: the bowler at that moment, and the fielder.
  const howOut = new Map<string, string>();
  for (const step of replay(entries, rules, target)) {
    const wicket = step.ball.wicket;
    if (!step.wicketFell || !wicket) continue;
    howOut.set(wicket.dismissed, dismissalText(wicket.type, name(names, step.before.bowler), wicket.fielder ? name(names, wicket.fielder) : undefined));
  }

  const batting: BattingRow[] = state.batting.map((line) => ({
    playerId: line.playerId,
    name: name(names, line.playerId),
    howOut: line.out ? (howOut.get(line.playerId) ?? "out") : line.howOut === "retired hurt" ? "retired hurt" : "not out",
    notOut: !line.out,
    runs: line.runs,
    balls: line.balls,
    fours: line.fours,
    sixes: line.sixes,
    strikeRate: line.balls > 0 ? Number(((line.runs * 100) / line.balls).toFixed(1)) : 0,
  }));

  const batted = new Set(state.batting.map((b) => b.playerId));

  const bowling: BowlingRow[] = state.bowling
    .filter((line) => line.legalBalls > 0 || line.runs > 0 || line.wides > 0 || line.noBalls > 0)
    .map((line) => ({
      playerId: line.playerId,
      name: name(names, line.playerId),
      overs: formatOvers(line.legalBalls),
      maidens: line.maidens,
      runs: line.runs,
      wickets: line.wickets,
      economy: line.legalBalls > 0 ? Number(((line.runs * 6) / line.legalBalls).toFixed(2)) : 0,
      wides: line.wides,
      noBalls: line.noBalls,
    }));

  const e = state.extras;
  return {
    total: state.total,
    wickets: state.wickets,
    overs: state.overs,
    extras: { ...e, total: e.wide + e.no_ball + e.bye + e.leg_bye + e.penalty },
    batting,
    didNotBat: squad.filter((id) => !batted.has(id)).map((id) => name(names, id)),
    bowling,
    fallOfWickets: state.fallOfWickets.map((f) => ({ wicketNo: f.wicketNo, score: f.score, name: name(names, f.playerId), overs: f.overs })),
  };
}
