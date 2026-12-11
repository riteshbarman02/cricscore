import "server-only";
import type { LiveSnapshot } from "@/lib/live-types";
import { loadScorerData, type ScorerData } from "@/lib/scorer";

function toSnapshot(data: ScorerData): LiveSnapshot {
  const { match, teams, innings } = data;
  const [a, b] = [teams[match.teamA.id], teams[match.teamB.id]];
  const tossWinner = match.tossWinnerId === a.id ? a : b;

  return {
    code: match.publicCode,
    status: match.status,
    resultText: match.resultText,
    potmName: match.potmId ? ([...a.players, ...b.players].find((p) => p.id === match.potmId)?.name ?? null) : null,
    tossText: match.tossDecision ? `${tossWinner.name} won the toss and chose to ${match.tossDecision} first.` : null,
    ballType: match.ballType,
    notes: match.notes,
    settings: {
      overs: match.overs,
      playersPerSide: match.playersPerSide,
      widePenalty: match.widePenalty,
      noBallPenalty: match.noBallPenalty,
      freeHit: match.freeHit,
      lastManStands: match.lastManStands,
      maxOversPerBowler: match.maxOversPerBowler,
    },
    teams: [a, b],
    innings: innings.map((i) => ({
      number: i.number,
      battingTeamId: i.battingTeamId,
      bowlingTeamId: i.bowlingTeamId,
      target: i.target,
      entries: i.entries,
    })),
  };
}

export async function loadLiveSnapshot(code: string): Promise<LiveSnapshot | null> {
  const data = await loadScorerData(code);
  return data ? toSnapshot(data) : null;
}
