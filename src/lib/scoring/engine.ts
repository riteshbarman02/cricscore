import type {
  BallChip,
  BallEntry,
  BallInput,
  BatterLine,
  BowlerLine,
  Entry,
  InningsState,
  Rules,
  WicketType,
} from "./types";

const BOWLER_WICKETS: WicketType[] = ["bowled", "caught", "lbw", "stumped", "hit_wicket", "caught_bowled"];
const NOT_A_WICKET: WicketType[] = ["retired_hurt"];

export const formatOvers = (legalBalls: number) => `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

const emptyState = (): InningsState => ({
  total: 0,
  wickets: 0,
  legalBalls: 0,
  overs: "0.0",
  striker: null,
  nonStriker: null,
  bowler: null,
  lastOverBowler: null,
  batting: [],
  bowling: [],
  thisOver: [],
  fallOfWickets: [],
  extras: { wide: 0, no_ball: 0, bye: 0, leg_bye: 0, penalty: 0 },
  isFreeHit: false,
  needsNewBatter: false,
  needsNewBowler: false,
  isOver: false,
  overReason: null,
  crr: 0,
});

const batter = (s: InningsState, id: string): BatterLine => {
  let line = s.batting.find((b) => b.playerId === id);
  if (!line) {
    line = { playerId: id, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, howOut: null };
    s.batting.push(line);
  }
  return line;
};

const bowlerLine = (s: InningsState, id: string): BowlerLine => {
  let line = s.bowling.find((b) => b.playerId === id);
  if (!line) {
    line = { playerId: id, legalBalls: 0, runs: 0, wickets: 0, maidens: 0, wides: 0, noBalls: 0 };
    s.bowling.push(line);
  }
  return line;
};

const maxWickets = (rules: Rules) => (rules.lastManStands ? rules.playersPerSide : rules.playersPerSide - 1);

/** `fell` is whether a wicket actually fell: a bowled on a free hit is recorded but is not out. */
const chipFor = (ball: BallInput, fell: boolean): Pick<BallChip, "kind" | "label"> => {
  if (fell) return { kind: "wicket", label: "W" };
  if (ball.extraType === "wide") return { kind: "wide", label: ball.extraRuns > 1 ? `${ball.extraRuns}wd` : "wd" };
  if (ball.extraType === "no_ball") {
    const label = ball.runsBat > 0 ? `${ball.runsBat}nb` : "nb";
    return { kind: "no_ball", label };
  }
  if (ball.extraType === "bye") return { kind: "bye", label: `${ball.extraRuns}b` };
  if (ball.extraType === "leg_bye") return { kind: "leg_bye", label: `${ball.extraRuns}lb` };
  if (ball.runsBat === 6) return { kind: "six", label: "6" };
  if (ball.runsBat === 4) return { kind: "four", label: "4" };
  if (ball.runsBat === 0) return { kind: "dot", label: "•" };
  return { kind: "run", label: String(ball.runsBat) };
};

const swap = (s: InningsState) => {
  [s.striker, s.nonStriker] = [s.nonStriker, s.striker];
};

/** Runs the batters physically ran on this ball (decides strike rotation). */
const runsRan = (ball: BallInput, rules: Rules) => {
  switch (ball.extraType) {
    case "wide":
      return Math.max(0, ball.extraRuns - rules.widePenalty);
    case "no_ball":
      return ball.runsBat + Math.max(0, ball.extraRuns - rules.noBallPenalty);
    case "bye":
    case "leg_bye":
      return ball.extraRuns;
    case "penalty":
      return 0;
    default:
      return ball.runsBat;
  }
};

const bowlerConceded = (ball: BallInput, rules: Rules) => {
  switch (ball.extraType) {
    case "wide":
      return ball.extraRuns;
    case "no_ball":
      return ball.runsBat + Math.min(ball.extraRuns, rules.noBallPenalty);
    case "bye":
    case "leg_bye":
    case "penalty":
      return 0;
    default:
      return ball.runsBat;
  }
};

function refreshEnd(s: InningsState, rules: Rules, target: number | null) {
  s.overs = formatOvers(s.legalBalls);
  s.crr = s.legalBalls ? Number(((s.total * 6) / s.legalBalls).toFixed(2)) : 0;
  if (s.overReason === "ended") {
    s.isOver = true;
    return;
  }
  if (target !== null && s.total >= target) {
    s.isOver = true;
    s.overReason = "target";
  } else if (s.legalBalls >= rules.overs * 6) {
    s.isOver = true;
    s.overReason = "overs";
  } else if (s.wickets >= maxWickets(rules)) {
    s.isOver = true;
    s.overReason = "all_out";
  } else {
    s.isOver = false;
    s.overReason = null;
  }
  if (s.isOver) {
    s.needsNewBatter = false;
    s.needsNewBowler = false;
  }
}

function applyBall(s: InningsState, entry: BallEntry, rules: Rules, overBowlerRuns: { value: number }) {
  if (!s.striker || !s.bowler) throw new Error("Ball recorded before openers were set");
  const striker = batter(s, s.striker);
  const bowler = bowlerLine(s, s.bowler);
  const legal = entry.extraType !== "wide" && entry.extraType !== "no_ball";
  const batterFaces = entry.extraType !== "wide";
  const batIsBoundaryEligible = entry.extraType === "none" || entry.extraType === "no_ball";

  s.total += entry.runsBat + entry.extraRuns;
  if (entry.extraType !== "none") s.extras[entry.extraType] += entry.extraRuns;
  if (batterFaces && entry.extraType !== "penalty") striker.balls += 1;
  if (entry.extraType === "none" || entry.extraType === "no_ball") striker.runs += entry.runsBat;
  if (batIsBoundaryEligible && entry.runsBat === 4) striker.fours += 1;
  if (batIsBoundaryEligible && entry.runsBat === 6) striker.sixes += 1;

  const conceded = bowlerConceded(entry, rules);
  bowler.runs += conceded;
  overBowlerRuns.value += conceded;
  if (entry.extraType === "wide") bowler.wides += 1;
  if (entry.extraType === "no_ball") bowler.noBalls += 1;
  if (legal) bowler.legalBalls += 1;

  if (runsRan(entry, rules) % 2 === 1) swap(s);

  const freeHitBall = s.isFreeHit;
  s.isFreeHit = rules.freeHit && entry.extraType === "no_ball";

  let fell = false;
  if (entry.wicket && !NOT_A_WICKET.includes(entry.wicket.type)) {
    const { type, dismissed } = entry.wicket;
    const protectedByFreeHit = freeHitBall && type !== "run_out" && type !== "obstructing";
    if (!protectedByFreeHit) {
      fell = true;
      const line = batter(s, dismissed);
      line.out = true;
      line.howOut = type;
      s.wickets += 1;
      if (BOWLER_WICKETS.includes(type)) bowler.wickets += 1;
      s.fallOfWickets.push({
        wicketNo: s.wickets,
        score: s.total,
        playerId: dismissed,
        overs: formatOvers(s.legalBalls + (legal ? 1 : 0)),
      });
      if (s.striker === dismissed) s.striker = null;
      else if (s.nonStriker === dismissed) s.nonStriker = null;
      s.needsNewBatter = true;
    }
  } else if (entry.wicket?.type === "retired_hurt") {
    const { dismissed } = entry.wicket;
    batter(s, dismissed).howOut = "retired hurt";
    if (s.striker === dismissed) s.striker = null;
    else if (s.nonStriker === dismissed) s.nonStriker = null;
    s.needsNewBatter = true;
  }

  s.thisOver.push({ seq: entry.seq, ...chipFor(entry, fell) });

  if (legal) {
    s.legalBalls += 1;
    if (s.legalBalls % 6 === 0) {
      // a maiden is an over with no runs charged to the bowler (byes and leg byes are not charged)
      if (overBowlerRuns.value === 0) bowler.maidens += 1;
      overBowlerRuns.value = 0;
      swap(s);
      s.lastOverBowler = s.bowler;
      s.bowler = null;
      s.needsNewBowler = true;
      s.thisOver = [];
    }
  }
}

/**
 * Derives everything about an innings from its ordered balls and events.
 * `target` is the runs needed to win (first innings total + 1) for a chase, else null.
 */
export function computeInnings(entries: Entry[], rules: Rules, target: number | null = null): InningsState {
  const s = emptyState();
  const overBowlerRuns = { value: 0 };
  const sorted = [...entries].sort((a, b) => a.seq - b.seq);

  for (const entry of sorted) {
    if (entry.kind === "ball") {
      applyBall(s, entry, rules, overBowlerRuns);
    } else if (entry.type === "openers") {
      s.striker = entry.striker;
      s.nonStriker = entry.nonStriker;
      s.bowler = entry.bowler;
      batter(s, entry.striker);
      batter(s, entry.nonStriker);
      bowlerLine(s, entry.bowler);
    } else if (entry.type === "new_batter") {
      if (s.striker === null) s.striker = entry.playerId;
      else s.nonStriker = entry.playerId;
      batter(s, entry.playerId);
      s.needsNewBatter = s.striker === null || s.nonStriker === null;
    } else if (entry.type === "new_bowler") {
      s.bowler = entry.playerId;
      bowlerLine(s, entry.playerId);
      s.needsNewBowler = false;
    } else if (entry.type === "swap_strike") {
      swap(s);
    } else if (entry.type === "innings_end") {
      s.overReason = "ended";
    }
  }

  refreshEnd(s, rules, target);
  return s;
}

/** Returns an error message if the ball cannot be recorded in this state, else null. */
export function validateBall(state: InningsState, ball: BallInput, rules: Rules): string | null {
  if (state.isOver) return "The innings is over";
  if (!state.striker || !state.nonStriker) return state.needsNewBatter ? "Choose the next batter first" : "Set the openers first";
  if (state.needsNewBowler || !state.bowler) return "Choose the next bowler first";
  if (ball.runsBat < 0 || ball.runsBat > 7 || ball.extraRuns < 0 || ball.extraRuns > 12) return "Runs are out of range";
  if (ball.extraType === "wide" && ball.runsBat !== 0) return "A wide has no runs off the bat";
  if (ball.extraType === "wide" && ball.extraRuns < rules.widePenalty) return "A wide must carry the wide penalty";
  if (ball.extraType === "no_ball" && ball.extraRuns < rules.noBallPenalty) return "A no-ball must carry the no-ball penalty";
  if ((ball.extraType === "bye" || ball.extraType === "leg_bye") && ball.runsBat !== 0) return "Byes have no runs off the bat";
  if (ball.wicket) {
    const { type, dismissed } = ball.wicket;
    if (dismissed !== state.striker && dismissed !== state.nonStriker) return "That batter is not at the crease";
    if (ball.extraType === "wide" && type !== "run_out" && type !== "stumped" && type !== "obstructing" && type !== "retired_hurt" && type !== "retired_out") {
      return "Only run out or stumped is allowed on a wide";
    }
    if (ball.extraType === "no_ball" && type !== "run_out" && type !== "obstructing" && type !== "retired_hurt" && type !== "retired_out") {
      return "Only run out is allowed on a no-ball";
    }
    if (type === "stumped" && ball.extraType !== "wide" && ball.extraType !== "none") return "Stumped needs a wide or a normal ball";
  }
  if (rules.maxOversPerBowler !== null) {
    const line = state.bowling.find((b) => b.playerId === state.bowler);
    if (line && line.legalBalls >= rules.maxOversPerBowler * 6) return "This bowler has bowled the maximum overs";
  }
  return null;
}

export type MatchResult = {
  winner: "first" | "second" | "tie" | null;
  text: string;
};

/** Result text once the second innings is over. */
export function matchResult(
  first: InningsState,
  second: InningsState,
  names: { first: string; second: string },
  rules: Rules,
): MatchResult {
  if (!second.isOver) return { winner: null, text: "Match in progress" };
  if (second.total > first.total) {
    const wicketsLeft = maxWickets(rules) - second.wickets;
    const ballsLeft = rules.overs * 6 - second.legalBalls;
    const balls = ballsLeft > 0 ? ` (${ballsLeft} ball${ballsLeft === 1 ? "" : "s"} left)` : "";
    return {
      winner: "second",
      text: `${names.second} won by ${wicketsLeft} wicket${wicketsLeft === 1 ? "" : "s"}${balls}`,
    };
  }
  if (second.total === first.total) return { winner: "tie", text: "Match tied" };
  const margin = first.total - second.total;
  return { winner: "first", text: `${names.first} won by ${margin} run${margin === 1 ? "" : "s"}` };
}
