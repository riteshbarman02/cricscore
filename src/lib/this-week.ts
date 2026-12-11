import "server-only";
import type { Player } from "@/lib/players";
import { serviceClient } from "@/lib/supabase/server";
import { buildTeammateHistory } from "@/lib/team-history";

export type MatchDay = { id: string; date: string; venue: string | null };

export type ConfirmedTeam = {
  id: string;
  name: string;
  color: string;
  captainId: string | null;
  ratingTotal: number;
  playerIds: string[];
};

export type ThisWeekData = {
  matchDay: MatchDay | null;
  players: Player[];
  presentIds: string[];
  teams: ConfirmedTeam[];
  history: [string, number][];
};

const HISTORY_WEEKS = 3;

/** Loads the newest match day with its attendance, confirmed teams and recent teammate history. */
export async function loadThisWeek(): Promise<ThisWeekData> {
  const db = serviceClient();

  const { data: playerRows, error: playersError } = await db
    .from("players")
    .select("id, name, nickname, role, skill_rating, batting_style, bowling_style, is_active")
    .eq("is_active", true)
    .order("name");
  if (playersError) throw new Error(playersError.message);
  const players = (playerRows ?? []) as Player[];

  const { data: days, error: daysError } = await db
    .from("match_days")
    .select("id, date, venue")
    .order("date", { ascending: false })
    .order("id", { ascending: false })
    .limit(HISTORY_WEEKS + 1);
  if (daysError) throw new Error(daysError.message);

  const matchDay = (days?.[0] as MatchDay | undefined) ?? null;
  if (!matchDay) return { matchDay: null, players, presentIds: [], teams: [], history: [] };

  const [attendance, teamRows] = await Promise.all([
    db.from("attendance").select("player_id, status").eq("match_day_id", matchDay.id),
    db
      .from("teams")
      .select("id, match_day_id, name, color, captain_id, rating_total, team_players(player_id)")
      .in("match_day_id", (days ?? []).map((d) => d.id)),
  ]);
  if (attendance.error) throw new Error(attendance.error.message);
  if (teamRows.error) throw new Error(teamRows.error.message);

  const presentIds = (attendance.data ?? []).filter((a) => a.status === "in").map((a) => a.player_id as string);

  type TeamRow = {
    id: string;
    match_day_id: string;
    name: string;
    color: string;
    captain_id: string | null;
    rating_total: number;
    team_players: { player_id: string }[];
  };
  const rows = (teamRows.data ?? []) as unknown as TeamRow[];

  const teams: ConfirmedTeam[] = rows
    .filter((t) => t.match_day_id === matchDay.id)
    // Side A is saved with the first colour (cyan, then amber), so ordering by colour keeps A and B stable across reloads.
    .sort((a, b) => a.color.localeCompare(b.color))
    .map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      captainId: t.captain_id,
      ratingTotal: Number(t.rating_total),
      playerIds: t.team_players.map((p) => p.player_id),
    }));

  const history = buildTeammateHistory(
    rows.filter((t) => t.match_day_id !== matchDay.id).map((t) => ({ players: t.team_players.map((p) => p.player_id) })),
  );

  return { matchDay, players, presentIds, teams, history };
}
