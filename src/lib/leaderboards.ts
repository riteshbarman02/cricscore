import { formatOversFromBalls, type PlayerTotals } from "./stats";

export type BoardRow = {
  playerId: string;
  /** The headline value. */
  label: string;
  /** A short line of context under the name. */
  detail: string;
};

export type Boards = {
  runs: BoardRow[];
  wickets: BoardRow[];
  sixes: BoardRow[];
  fours: BoardRow[];
  highest: BoardRow[];
  bestBowling: BoardRow[];
  strikeRate: BoardRow[];
  economy: BoardRow[];
  mvp: BoardRow[];
  potm: BoardRow[];
  winRate: BoardRow[];
};

/** Minimums so a lucky single ball cannot top a rate table. Sized for short turf matches. */
export const minimums = { strikeRateBalls: 15, economyBalls: 12, winRateMatches: 3 } as const;

type Scored = { t: PlayerTotals; score: number; label: string; detail: string };

function top(rows: Scored[], limit: number): BoardRow[] {
  return rows
    .sort((a, b) => b.score - a.score || b.t.matches - a.t.matches || a.t.playerId.localeCompare(b.t.playerId))
    .slice(0, limit)
    .map(({ t, label, detail }) => ({ playerId: t.playerId, label, detail }));
}

const num = (value: number | null, places = 1) => (value === null ? "-" : value.toFixed(places));

export function buildBoards(totals: PlayerTotals[], limit = 5): Boards {
  const bats = totals.filter((t) => t.batting.innings > 0);
  const bowls = totals.filter((t) => t.bowling.innings > 0);

  return {
    runs: top(
      bats.filter((t) => t.batting.runs > 0).map((t) => ({ t, score: t.batting.runs, label: String(t.batting.runs), detail: `${t.batting.innings} inn · avg ${num(t.batting.average)} · SR ${num(t.batting.strikeRate)}` })),
      limit,
    ),
    wickets: top(
      bowls.filter((t) => t.bowling.wickets > 0).map((t) => ({
        t,
        score: t.bowling.wickets,
        label: String(t.bowling.wickets),
        detail: `${formatOversFromBalls(t.bowling.balls)} ov · econ ${num(t.bowling.economy)} · best ${t.bowling.best?.wickets ?? 0}/${t.bowling.best?.runs ?? 0}`,
      })),
      limit,
    ),
    sixes: top(bats.filter((t) => t.batting.sixes > 0).map((t) => ({ t, score: t.batting.sixes, label: String(t.batting.sixes), detail: `${t.batting.innings} inn` })), limit),
    fours: top(bats.filter((t) => t.batting.fours > 0).map((t) => ({ t, score: t.batting.fours, label: String(t.batting.fours), detail: `${t.batting.innings} inn` })), limit),
    highest: top(
      bats.filter((t) => (t.batting.highest?.runs ?? 0) > 0).map((t) => ({
        t,
        score: t.batting.highest!.runs,
        label: `${t.batting.highest!.runs}${t.batting.highest!.notOut ? "*" : ""}`,
        detail: `off ${t.batting.highest!.balls} balls`,
      })),
      limit,
    ),
    bestBowling: top(
      bowls.filter((t) => (t.bowling.best?.wickets ?? 0) > 0).map((t) => ({
        t,
        score: t.bowling.best!.wickets * 1000 - t.bowling.best!.runs, // more wickets first, then fewer runs
        label: `${t.bowling.best!.wickets}/${t.bowling.best!.runs}`,
        detail: `${t.bowling.innings} inn`,
      })),
      limit,
    ),
    strikeRate: top(
      bats.filter((t) => t.batting.balls >= minimums.strikeRateBalls && t.batting.strikeRate !== null).map((t) => ({
        t,
        score: t.batting.strikeRate!,
        label: t.batting.strikeRate!.toFixed(1),
        detail: `${t.batting.runs} off ${t.batting.balls} balls`,
      })),
      limit,
    ),
    economy: top(
      bowls.filter((t) => t.bowling.balls >= minimums.economyBalls && t.bowling.economy !== null).map((t) => ({
        t,
        score: -t.bowling.economy!, // lower is better
        label: t.bowling.economy!.toFixed(2),
        detail: `${formatOversFromBalls(t.bowling.balls)} ov · ${t.bowling.wickets} wkts`,
      })),
      limit,
    ),
    mvp: top(totals.filter((t) => t.mvp > 0).map((t) => ({ t, score: t.mvp, label: String(Math.round(t.mvp)), detail: `${t.matches} match${t.matches === 1 ? "" : "es"}` })), limit),
    potm: top(totals.filter((t) => t.potm > 0).map((t) => ({ t, score: t.potm, label: String(t.potm), detail: `${t.matches} match${t.matches === 1 ? "" : "es"}` })), limit),
    winRate: top(
      totals.filter((t) => t.matches >= minimums.winRateMatches).map((t) => ({
        t,
        score: t.wins / t.matches,
        label: `${Math.round((t.wins / t.matches) * 100)}%`,
        detail: `${t.wins} of ${t.matches}`,
      })),
      limit,
    ),
  };
}
