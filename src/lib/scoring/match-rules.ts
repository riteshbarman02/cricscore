import type { Rules } from "./types";

/** The match settings the scoring engine cares about. */
export type MatchRuleSettings = {
  overs: number;
  playersPerSide: number;
  widePenalty: number;
  noBallPenalty: number;
  freeHit: boolean;
  lastManStands: boolean;
  maxOversPerBowler: number | null;
};

/** Engine rules for one innings. A team with fewer players than the match setting limits the wickets. */
export function rulesFor(settings: MatchRuleSettings, battingTeamSize: number): Rules {
  return {
    overs: settings.overs,
    playersPerSide: Math.max(2, Math.min(settings.playersPerSide, battingTeamSize)),
    widePenalty: settings.widePenalty,
    noBallPenalty: settings.noBallPenalty,
    freeHit: settings.freeHit,
    lastManStands: settings.lastManStands,
    maxOversPerBowler: settings.maxOversPerBowler,
  };
}
