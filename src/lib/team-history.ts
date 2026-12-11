import { pairKey } from "@/lib/shuffle";

/** Counts how many past teams each pair of players shared. Keys match shuffleTeams' teammateHistory. */
export function buildTeammateHistory(teams: { players: string[] }[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const team of teams) {
    for (let i = 0; i < team.players.length; i++) {
      for (let j = i + 1; j < team.players.length; j++) {
        const key = pairKey(team.players[i], team.players[j]);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
  }
  return [...counts.entries()];
}
