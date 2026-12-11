export type ExtraType = "none" | "wide" | "no_ball" | "bye" | "leg_bye" | "penalty";

export type WicketType =
  | "bowled"
  | "caught"
  | "lbw"
  | "run_out"
  | "stumped"
  | "hit_wicket"
  | "caught_bowled"
  | "retired_hurt"
  | "retired_out"
  | "obstructing"
  | "timed_out";

export type Rules = {
  overs: number;
  playersPerSide: number;
  widePenalty: number;
  noBallPenalty: number;
  freeHit: boolean;
  lastManStands: boolean;
  maxOversPerBowler: number | null;
};

export const defaultRules: Rules = {
  overs: 6,
  playersPerSide: 8,
  widePenalty: 1,
  noBallPenalty: 1,
  freeHit: true,
  lastManStands: false,
  maxOversPerBowler: null,
};

/** Input for one delivery. extraRuns is the total of extras credited on it (penalty included). */
export type BallInput = {
  runsBat: number;
  extraType: ExtraType;
  extraRuns: number;
  wicket?: { type: WicketType; dismissed: string; fielder?: string };
};

export type BallEntry = BallInput & { kind: "ball"; seq: number };

export type EventEntry = { kind: "event"; seq: number } & (
  | { type: "openers"; striker: string; nonStriker: string; bowler: string }
  | { type: "new_batter"; playerId: string }
  | { type: "new_bowler"; playerId: string }
  | { type: "swap_strike" }
  | { type: "innings_end" }
);

export type Entry = BallEntry | EventEntry;

export type BatterLine = {
  playerId: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out: boolean;
  howOut: string | null;
};

export type BowlerLine = {
  playerId: string;
  legalBalls: number;
  runs: number;
  wickets: number;
  maidens: number;
  wides: number;
  noBalls: number;
};

export type ChipKind = "dot" | "run" | "four" | "six" | "wicket" | "wide" | "no_ball" | "bye" | "leg_bye";

export type BallChip = { seq: number; kind: ChipKind; label: string };

export type FallOfWicket = { wicketNo: number; score: number; playerId: string; overs: string };

export type InningsState = {
  total: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  striker: string | null;
  nonStriker: string | null;
  bowler: string | null;
  lastOverBowler: string | null;
  batting: BatterLine[];
  bowling: BowlerLine[];
  thisOver: BallChip[];
  fallOfWickets: FallOfWicket[];
  extras: { wide: number; no_ball: number; bye: number; leg_bye: number; penalty: number };
  isFreeHit: boolean;
  needsNewBatter: boolean;
  needsNewBowler: boolean;
  isOver: boolean;
  overReason: "overs" | "all_out" | "target" | "ended" | null;
  crr: number;
};
