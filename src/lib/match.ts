import "server-only";
import { serviceClient } from "@/lib/supabase/server";

export type MatchTeam = { id: string; name: string; color: string };

export type MatchSummary = {
  id: string;
  publicCode: string;
  status: "scheduled" | "live" | "innings_break" | "completed" | "abandoned";
  overs: number;
  playersPerSide: number;
  ballType: string;
  notes: string;
  freeHit: boolean;
  lastManStands: boolean;
  maxOversPerBowler: number | null;
  widePenalty: number;
  noBallPenalty: number;
  tossWinnerId: string | null;
  tossDecision: "bat" | "bowl" | null;
  resultText: string | null;
  potmId: string | null;
  createdAt: string;
  teamA: MatchTeam;
  teamB: MatchTeam;
};

type Row = {
  id: string;
  public_code: string;
  status: MatchSummary["status"];
  overs: number;
  players_per_side: number;
  ball_type: string;
  rules: Record<string, unknown> | null;
  toss_winner_id: string | null;
  toss_decision: "bat" | "bowl" | null;
  result_text: string | null;
  potm_player_id: string | null;
  created_at: string;
  team_a: MatchTeam;
  team_b: MatchTeam;
};

const columns =
  "id, public_code, status, overs, players_per_side, ball_type, rules, toss_winner_id, toss_decision, result_text, potm_player_id, created_at, " +
  "team_a:teams!matches_team_a_id_fkey(id, name, color), team_b:teams!matches_team_b_id_fkey(id, name, color)";

function toSummary(row: Row): MatchSummary {
  const rules = row.rules ?? {};
  const num = (key: string, fallback: number) => (typeof rules[key] === "number" ? (rules[key] as number) : fallback);
  return {
    id: row.id,
    publicCode: row.public_code,
    status: row.status,
    overs: row.overs,
    playersPerSide: row.players_per_side,
    ballType: row.ball_type,
    notes: typeof rules.notes === "string" ? rules.notes : "",
    freeHit: rules.freeHit !== false,
    lastManStands: rules.lastManStands === true,
    maxOversPerBowler: typeof rules.maxOversPerBowler === "number" ? rules.maxOversPerBowler : null,
    widePenalty: num("widePenalty", 1),
    noBallPenalty: num("noBallPenalty", 1),
    tossWinnerId: row.toss_winner_id,
    tossDecision: row.toss_decision,
    resultText: row.result_text,
    potmId: row.potm_player_id,
    createdAt: row.created_at,
    teamA: row.team_a,
    teamB: row.team_b,
  };
}

export async function loadMatchByCode(code: string): Promise<MatchSummary | null> {
  const { data, error } = await serviceClient().from("matches").select(columns).eq("public_code", code).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toSummary(data as unknown as Row) : null;
}

export async function loadRecentMatches(limit = 30): Promise<MatchSummary[]> {
  const { data, error } = await serviceClient()
    .from("matches")
    .select(columns)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as Row[]).map(toSummary);
}

export const statusLabel: Record<MatchSummary["status"], string> = {
  scheduled: "Not started",
  live: "Live",
  innings_break: "Innings break",
  completed: "Completed",
  abandoned: "Abandoned",
};
