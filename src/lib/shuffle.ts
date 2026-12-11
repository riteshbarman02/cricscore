export type PlayerRole = "batter" | "bowler" | "all-rounder" | "keeper";

export type Shufflable = {
  id: string;
  name: string;
  role: PlayerRole;
  rating: number;
};

export type ShuffleOptions = {
  /** How many times each pair of players (key "idA|idB", ids sorted) were teammates recently. */
  teammateHistory?: Map<string, number>;
  /** Players that must stay together on the given side. */
  locked?: Record<string, "A" | "B">;
  random?: () => number;
  iterations?: number;
};

export type ShuffleResult = {
  teamA: Shufflable[];
  teamB: Shufflable[];
  ratingA: number;
  ratingB: number;
  score: number;
};

export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

const sum = (players: Shufflable[]) => players.reduce((t, p) => t + p.rating, 0);
const count = (players: Shufflable[], role: PlayerRole) => players.filter((p) => p.role === role).length;

/** Lower is better: rating gap, role imbalance, and how often these teammates were together lately. */
export function scoreTeams(a: Shufflable[], b: Shufflable[], history?: Map<string, number>): number {
  const ratingGap = Math.abs(sum(a) - sum(b));
  const roleGap =
    Math.abs(count(a, "keeper") - count(b, "keeper")) * 2 +
    Math.abs(count(a, "bowler") + count(a, "all-rounder") - (count(b, "bowler") + count(b, "all-rounder"))) +
    Math.abs(count(a, "batter") - count(b, "batter"));
  let repeats = 0;
  if (history) {
    for (const team of [a, b]) {
      for (let i = 0; i < team.length; i++) {
        for (let j = i + 1; j < team.length; j++) repeats += history.get(pairKey(team[i].id, team[j].id)) ?? 0;
      }
    }
  }
  const sizeGap = Math.abs(a.length - b.length) > 1 ? 1000 : 0;
  return ratingGap * 1 + roleGap * 0.6 + repeats * 0.4 + sizeGap;
}

/**
 * Snake-draft by rating (with a little noise so Reshuffle differs), then try random swaps
 * and keep the ones that lower the score.
 */
export function shuffleTeams(players: Shufflable[], options: ShuffleOptions = {}): ShuffleResult {
  const random = options.random ?? Math.random;
  const iterations = options.iterations ?? 400;
  const locked = options.locked ?? {};

  const ordered = [...players]
    .map((p) => ({ p, key: p.rating + (random() - 0.5) * 1.5 }))
    .sort((x, y) => y.key - x.key)
    .map((x) => x.p);

  let teamA: Shufflable[] = [];
  let teamB: Shufflable[] = [];
  ordered.forEach((p, i) => {
    const forced = locked[p.id];
    const snakeToA = i % 4 === 0 || i % 4 === 3;
    if (forced === "A" || (!forced && snakeToA)) teamA.push(p);
    else teamB.push(p);
  });

  let best = scoreTeams(teamA, teamB, options.teammateHistory);
  for (let n = 0; n < iterations; n++) {
    const i = Math.floor(random() * teamA.length);
    const j = Math.floor(random() * teamB.length);
    if (teamA[i] === undefined || teamB[j] === undefined) continue;
    if (locked[teamA[i].id] || locked[teamB[j].id]) continue;
    const nextA = teamA.map((p, k) => (k === i ? teamB[j] : p));
    const nextB = teamB.map((p, k) => (k === j ? teamA[i] : p));
    const next = scoreTeams(nextA, nextB, options.teammateHistory);
    if (next < best) {
      best = next;
      teamA = nextA;
      teamB = nextB;
    }
  }

  return { teamA, teamB, ratingA: sum(teamA), ratingB: sum(teamB), score: best };
}
