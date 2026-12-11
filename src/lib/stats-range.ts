import type { MatchInput } from "./stats";

export type StatsRange = "all" | "year" | "recent";

export const rangeOptions: { id: StatsRange; label: string }[] = [
  { id: "all", label: "All time" },
  { id: "year", label: "This year" },
  { id: "recent", label: "Last 5 weeks" },
];

/** Reads the `?range=` value from the address bar, falling back to all time. */
export function parseRange(value: string | string[] | undefined): StatsRange {
  const first = Array.isArray(value) ? value[0] : value;
  return rangeOptions.some((option) => option.id === first) ? (first as StatsRange) : "all";
}

/**
 * Narrows the matches to a period. "Last 5 weeks" means the last five match days that had a
 * match, because the group plays weekly and skips weeks.
 */
export function filterByRange(matches: MatchInput[], range: StatsRange, today: Date): MatchInput[] {
  if (range === "year") return matches.filter((m) => m.date.slice(0, 4) === String(today.getFullYear()));
  if (range === "recent") {
    const recentDays = new Set([...new Set(matches.map((m) => m.date))].sort().slice(-5));
    return matches.filter((m) => recentDays.has(m.date));
  }
  return matches;
}
