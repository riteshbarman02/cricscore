import type { Phase, PlayerRef, ScorerData } from "@/lib/scorer";
import type { InningsState } from "@/lib/scoring/types";

type TeamView = { id: string; name: string; color: string; players: PlayerRef[] };

/** Everything the scorer screens need, as plain data that can cross to the browser. */
export type PanelData = {
  code: string;
  phase: Phase;
  inningsNumber: number;
  matchTitle: string;
  batting: TeamView;
  bowling: TeamView;
  overs: number;
  widePenalty: number;
  noBallPenalty: number;
  maxOversPerBowler: number | null;
  target: number | null;
  firstInnings: { teamName: string; total: number; wickets: number; overs: string } | null;
  state: InningsState | null;
  canUndo: boolean;
  result: string | null;
  nextInningsPending: boolean;
  /** True until the toss is recorded; the scorer must do it before the first innings. */
  tossPending: boolean;
  sides: { a: { id: string; name: string }; b: { id: string; name: string } };
};

const view = (team: ScorerData["teams"][string]): TeamView => ({ id: team.id, name: team.name, color: team.color, players: team.players });

export function toPanelData(data: ScorerData, code: string): PanelData {
  const { match, teams, innings, current, phase } = data;

  // Before any innings exists, show the first batting side from the toss.
  const battingId = current?.battingTeamId ?? (match.tossDecision === "bowl"
    ? (match.tossWinnerId === match.teamA.id ? match.teamB.id : match.teamA.id)
    : (match.tossWinnerId ?? match.teamA.id));
  const bowlingId = battingId === match.teamA.id ? match.teamB.id : match.teamA.id;

  const first = innings[0];
  const firstInnings =
    first && (innings.length > 1 || phase === "break" || phase === "done")
      ? { teamName: teams[first.battingTeamId].name, total: first.state.total, wickets: first.state.wickets, overs: first.state.overs }
      : null;

  // In the break, or after it, the second innings' batting side is the first innings' bowling side.
  const inBreak = phase === "break";
  const batting = inBreak ? bowlingId : battingId;
  const bowling = inBreak ? battingId : bowlingId;

  return {
    code,
    phase,
    inningsNumber: inBreak ? 2 : (current?.number ?? 1),
    matchTitle: `${match.teamA.name} vs ${match.teamB.name}`,
    batting: view(teams[batting]),
    bowling: view(teams[bowling]),
    overs: match.overs,
    widePenalty: match.widePenalty,
    noBallPenalty: match.noBallPenalty,
    maxOversPerBowler: match.maxOversPerBowler,
    target: current?.target ?? (inBreak && first ? first.state.total + 1 : null),
    firstInnings,
    state: current && current.hasOpeners ? current.state : null,
    canUndo: Boolean(current && current.hasOpeners && current.entries.some((e) => !(e.kind === "event" && e.type === "openers"))),
    result: phase === "done" ? match.resultText : null,
    nextInningsPending: inBreak,
    tossPending: !match.tossWinnerId || !match.tossDecision,
    sides: { a: { id: match.teamA.id, name: match.teamA.name }, b: { id: match.teamB.id, name: match.teamB.name } },
  };
}
