import { describe, expect, it } from "vitest";
import { pairKey, shuffleTeams, type Shufflable } from "./shuffle";

// small deterministic random so tests do not flake
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const roles = ["batter", "bowler", "all-rounder", "keeper"] as const;
const pool: Shufflable[] = Array.from({ length: 16 }, (_, i) => ({
  id: `p${i}`,
  name: `Player ${i}`,
  role: roles[i % 4],
  rating: 3 + ((i * 7) % 8),
}));

describe("shuffleTeams", () => {
  it("splits every player into exactly one team", () => {
    const { teamA, teamB } = shuffleTeams(pool, { random: seeded(1) });
    const ids = [...teamA, ...teamB].map((p) => p.id).sort();
    expect(ids).toEqual(pool.map((p) => p.id).sort());
    expect(teamA.length).toBe(8);
    expect(teamB.length).toBe(8);
  });

  it("keeps team ratings close", () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { ratingA, ratingB } = shuffleTeams(pool, { random: seeded(seed) });
      expect(Math.abs(ratingA - ratingB)).toBeLessThanOrEqual(2);
    }
  });

  it("gives odd pools a difference of at most one player", () => {
    const { teamA, teamB } = shuffleTeams(pool.slice(0, 15), { random: seeded(3) });
    expect(Math.abs(teamA.length - teamB.length)).toBeLessThanOrEqual(1);
  });

  it("respects locked players", () => {
    const { teamA, teamB } = shuffleTeams(pool, { random: seeded(5), locked: { p0: "B", p1: "B", p2: "A" } });
    expect(teamB.map((p) => p.id)).toEqual(expect.arrayContaining(["p0", "p1"]));
    expect(teamA.map((p) => p.id)).toContain("p2");
  });

  it("avoids repeating recent teammates when it can", () => {
    const history = new Map<string, number>();
    const first = shuffleTeams(pool, { random: seeded(7) });
    for (const team of [first.teamA, first.teamB]) {
      for (let i = 0; i < team.length; i++)
        for (let j = i + 1; j < team.length; j++) history.set(pairKey(team[i].id, team[j].id), 3);
    }
    const again = shuffleTeams(pool, { random: seeded(7), teammateHistory: history, iterations: 1500 });
    const sameSide = (a: Shufflable[], b: Shufflable[]) => a.filter((p) => b.some((q) => q.id === p.id)).length;
    const overlap = Math.max(sameSide(again.teamA, first.teamA), sameSide(again.teamA, first.teamB));
    expect(overlap).toBeLessThan(8);
  });
});
