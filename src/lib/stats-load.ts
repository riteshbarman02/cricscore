import "server-only";
import { rulesFor } from "@/lib/scoring/match-rules";
import { rowsToEntries, type BallRow, type EventRow } from "@/lib/scoring/entries";
import type { InningsInput, MatchInput } from "@/lib/stats";
import { serviceClient } from "@/lib/supabase/server";

export type PlayerInfo = { id: string; name: string; role: string; rating: number; isActive: boolean; photoUrl: string | null };

export type StatsData = {
  /** Finished matches, oldest first. */
  matches: MatchInput[];
  players: Record<string, PlayerInfo>;
};

const PAGE = 1000; // the database returns at most this many rows per request
const CHUNK = 40; // ids per `in (...)` filter, to keep the request address short

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

async function readAll<T>(query: (from: number, to: number) => Page<T>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

const chunks = <T>(items: T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

type MatchRow = {
  id: string;
  overs: number;
  players_per_side: number;
  rules: Record<string, unknown> | null;
  winner_team_id: string | null;
  team_a_id: string;
  team_b_id: string;
  created_at: string;
  match_days: { date: string } | { date: string }[] | null;
};

/** Everything the stats and leaderboards need: every finished match, rebuilt ball by ball. */
export async function loadStatsData(): Promise<StatsData> {
  const db = serviceClient();

  const [playerRows, matchRows] = await Promise.all([
    readAll<{ id: string; name: string; role: string; skill_rating: number; is_active: boolean; photo_url: string | null }>((from, to) =>
      db.from("players").select("id, name, role, skill_rating, is_active, photo_url").order("id").range(from, to),
    ),
    readAll<MatchRow>((from, to) =>
      db
        .from("matches")
        .select("id, overs, players_per_side, rules, winner_team_id, team_a_id, team_b_id, created_at, match_days(date)")
        .eq("status", "completed")
        .order("id")
        .range(from, to) as unknown as Page<MatchRow>,
    ),
  ]);

  const players: Record<string, PlayerInfo> = {};
  for (const p of playerRows) players[p.id] = { id: p.id, name: p.name, role: p.role, rating: Number(p.skill_rating), isActive: p.is_active, photoUrl: p.photo_url };

  if (matchRows.length === 0) return { matches: [], players };

  const matchIds = matchRows.map((m) => m.id);
  const teamIds = [...new Set(matchRows.flatMap((m) => [m.team_a_id, m.team_b_id]))];

  const teamPlayers = (
    await Promise.all(
      chunks(teamIds, CHUNK).map((ids) =>
        readAll<{ team_id: string; player_id: string }>((from, to) => db.from("team_players").select("team_id, player_id").in("team_id", ids).order("team_id").order("player_id").range(from, to)),
      ),
    )
  ).flat();

  const inningsRows = (
    await Promise.all(
      chunks(matchIds, CHUNK).map((ids) =>
        readAll<{ id: string; match_id: string; number: number; batting_team_id: string; bowling_team_id: string; target: number | null }>((from, to) =>
          db.from("innings").select("id, match_id, number, batting_team_id, bowling_team_id, target").in("match_id", ids).order("id").range(from, to),
        ),
      ),
    )
  ).flat();

  const inningsIds = inningsRows.map((i) => i.id);
  const ballRows = (
    await Promise.all(
      chunks(inningsIds, CHUNK).map((ids) =>
        readAll<BallRow & { innings_id: string }>((from, to) =>
          db
            .from("balls")
            .select("innings_id, seq, runs_bat, extra_type, extra_runs, wicket_type, dismissed_player_id, fielder_id")
            .in("innings_id", ids)
            .order("innings_id")
            .order("seq")
            .range(from, to) as unknown as Page<BallRow & { innings_id: string }>,
        ),
      ),
    )
  ).flat();
  const eventRows = (
    await Promise.all(
      chunks(inningsIds, CHUNK).map((ids) =>
        readAll<EventRow & { innings_id: string }>((from, to) =>
          db.from("match_events").select("innings_id, seq, type, payload").in("innings_id", ids).order("innings_id").order("seq").range(from, to) as unknown as Page<EventRow & { innings_id: string }>,
        ),
      ),
    )
  ).flat();

  const membersOf = new Map<string, string[]>();
  for (const row of teamPlayers) membersOf.set(row.team_id, [...(membersOf.get(row.team_id) ?? []), row.player_id]);

  const matches: MatchInput[] = matchRows.map((row) => {
    const rules = row.rules ?? {};
    const num = (key: string, fallback: number) => (typeof rules[key] === "number" ? (rules[key] as number) : fallback);
    const settings = {
      overs: row.overs,
      playersPerSide: row.players_per_side,
      widePenalty: num("widePenalty", 1),
      noBallPenalty: num("noBallPenalty", 1),
      freeHit: rules.freeHit !== false,
      lastManStands: rules.lastManStands === true,
      maxOversPerBowler: typeof rules.maxOversPerBowler === "number" ? (rules.maxOversPerBowler as number) : null,
    };

    const innings: InningsInput[] = inningsRows
      .filter((i) => i.match_id === row.id)
      .sort((a, b) => a.number - b.number)
      .map((i) => ({
        battingTeamId: i.batting_team_id,
        bowlingTeamId: i.bowling_team_id,
        entries: rowsToEntries(
          ballRows.filter((b) => b.innings_id === i.id),
          eventRows.filter((e) => e.innings_id === i.id),
        ),
        rules: rulesFor(settings, membersOf.get(i.batting_team_id)?.length ?? settings.playersPerSide),
        target: i.target,
      }));

    const day = Array.isArray(row.match_days) ? row.match_days[0]?.date : row.match_days?.date;
    return {
      id: row.id,
      date: day ?? row.created_at.slice(0, 10),
      winnerTeamId: row.winner_team_id,
      teams: { [row.team_a_id]: membersOf.get(row.team_a_id) ?? [], [row.team_b_id]: membersOf.get(row.team_b_id) ?? [] },
      innings,
    };
  });

  matches.sort((a, b) => a.date.localeCompare(b.date));
  return { matches, players };
}
