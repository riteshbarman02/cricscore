import "server-only";
import { buildBoards } from "@/lib/leaderboards";
import { loadLiveSnapshot } from "@/lib/live";
import { loadRecentMatches } from "@/lib/match";
import { buildResultCard, type ResultCard } from "@/lib/result-card";
import { aggregate } from "@/lib/stats";
import { loadStatsData } from "@/lib/stats-load";

export type Performer = {
  playerId: string;
  name: string;
  photoUrl: string | null;
  /** The category, such as "Most runs". */
  title: string;
  /** A tag in the corner, such as "Orange cap". */
  badge: string | null;
  value: string;
  unit: string;
};

export type HomeData = {
  cards: ResultCard[];
  performers: Performer[];
};

/** Live matches come first, then the newest. */
const priority = (card: ResultCard) => (card.status === "live" ? 0 : card.status === "break" ? 1 : 2);

async function loadCards(limit: number): Promise<ResultCard[]> {
  const matches = await loadRecentMatches(limit);
  const snapshots = await Promise.all(matches.map((m) => loadLiveSnapshot(m.publicCode)));
  const cards = snapshots.flatMap((snapshot) => (snapshot ? [buildResultCard(snapshot)] : []));
  // a stable sort keeps newest-first within each group
  return cards.sort((a, b) => priority(a) - priority(b));
}

async function loadPerformers(): Promise<Performer[]> {
  const { matches, players } = await loadStatsData();
  if (matches.length === 0) return [];

  const boards = buildBoards([...aggregate(matches).values()], 1);
  const pick = (rows: { playerId: string; label: string }[], title: string, badge: string | null, unit: string): Performer[] => {
    const row = rows[0];
    const player = row ? players[row.playerId] : undefined;
    return row && player ? [{ playerId: player.id, name: player.name, photoUrl: player.photoUrl, title, badge, value: row.label, unit }] : [];
  };

  return [
    ...pick(boards.runs, "Most runs", "Orange cap", "runs"),
    ...pick(boards.wickets, "Most wickets", "Purple cap", "wickets"),
    ...pick(boards.mvp, "MVP", null, "points"),
    ...pick(boards.sixes, "Most sixes", null, "sixes"),
    ...pick(boards.highest, "Highest score", null, "runs"),
  ];
}

export async function loadHome(limit = 8): Promise<HomeData> {
  const [cards, performers] = await Promise.all([loadCards(limit), loadPerformers()]);
  return { cards, performers };
}

export { loadCards };
