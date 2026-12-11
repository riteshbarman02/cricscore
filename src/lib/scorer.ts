import "server-only";
import { cookies } from "next/headers";
import { loadMatchByCode, type MatchSummary } from "@/lib/match";
import { computeInnings, matchResult } from "@/lib/scoring/engine";
import { rulesFor } from "@/lib/scoring/match-rules";
import { nextSeq, rowsToEntries, type BallRow, type EventRow } from "@/lib/scoring/entries";
import { matchPlayers, playerOfTheMatch } from "@/lib/stats";
import type { BallInput, Entry, InningsState, Rules } from "@/lib/scoring/types";
import { readScorerToken, scorerCookieName } from "@/lib/scorer-session";
import { serviceClient } from "@/lib/supabase/server";

export type PlayerRef = { id: string; name: string; photoUrl: string | null };
export type TeamInfo = { id: string; name: string; color: string; players: PlayerRef[] };

export type InningsData = {
  id: string;
  number: number;
  battingTeamId: string;
  bowlingTeamId: string;
  target: number | null;
  isClosed: boolean;
  entries: Entry[];
  rules: Rules;
  state: InningsState;
  hasOpeners: boolean;
};

export type Phase = "setup" | "scoring" | "break" | "done";

export type ScorerData = {
  match: MatchSummary;
  teams: Record<string, TeamInfo>;
  innings: InningsData[];
  current: InningsData | null;
  phase: Phase;
};

/** Who bats in the first innings, from the toss. */
export function firstBattingTeam(match: MatchSummary) {
  const loser = match.tossWinnerId === match.teamA.id ? match.teamB.id : match.teamA.id;
  const winner = match.tossWinnerId === match.teamA.id ? match.teamA.id : match.teamB.id;
  return match.tossDecision === "bowl" ? loser : winner;
}

function phaseOf(innings: InningsData[]): Phase {
  const current = innings[innings.length - 1];
  if (!current || !current.hasOpeners) return "setup";
  if (current.state.isOver) return current.number >= 2 ? "done" : "break";
  return "scoring";
}

export async function loadScorerData(code: string): Promise<ScorerData | null> {
  const match = await loadMatchByCode(code);
  if (!match) return null;
  const db = serviceClient();

  const [teamPlayers, inningsRows] = await Promise.all([
    db
      .from("team_players")
      .select("team_id, players(id, name, photo_url)")
      .in("team_id", [match.teamA.id, match.teamB.id]),
    db
      .from("innings")
      .select("id, number, batting_team_id, bowling_team_id, target, is_closed")
      .eq("match_id", match.id)
      .order("number"),
  ]);
  if (teamPlayers.error) throw new Error(teamPlayers.error.message);
  if (inningsRows.error) throw new Error(inningsRows.error.message);

  const teams: Record<string, TeamInfo> = {
    [match.teamA.id]: { ...match.teamA, players: [] },
    [match.teamB.id]: { ...match.teamB, players: [] },
  };
  for (const row of (teamPlayers.data ?? []) as unknown as { team_id: string; players: { id: string; name: string; photo_url: string | null } }[]) {
    teams[row.team_id]?.players.push({ id: row.players.id, name: row.players.name, photoUrl: row.players.photo_url });
  }
  for (const team of Object.values(teams)) team.players.sort((a, b) => a.name.localeCompare(b.name));

  const ids = (inningsRows.data ?? []).map((i) => i.id as string);
  const [balls, events] = ids.length
    ? await Promise.all([
        db
          .from("balls")
          .select("innings_id, seq, runs_bat, extra_type, extra_runs, wicket_type, dismissed_player_id, fielder_id")
          .in("innings_id", ids),
        db.from("match_events").select("innings_id, seq, type, payload").in("innings_id", ids),
      ])
    : [{ data: [], error: null }, { data: [], error: null }];
  if (balls.error) throw new Error(balls.error.message);
  if (events.error) throw new Error(events.error.message);

  const innings: InningsData[] = [];
  for (const row of inningsRows.data ?? []) {
    const ballRows = ((balls.data ?? []) as unknown as (BallRow & { innings_id: string })[]).filter((b) => b.innings_id === row.id);
    const eventRows = ((events.data ?? []) as unknown as (EventRow & { innings_id: string })[]).filter((e) => e.innings_id === row.id);
    const entries = rowsToEntries(ballRows, eventRows);
    const rules = rulesFor(match, teams[row.batting_team_id as string]?.players.length ?? match.playersPerSide);
    const target = (row.target as number | null) ?? null;
    innings.push({
      id: row.id as string,
      number: row.number as number,
      battingTeamId: row.batting_team_id as string,
      bowlingTeamId: row.bowling_team_id as string,
      target,
      isClosed: Boolean(row.is_closed),
      entries,
      rules,
      state: computeInnings(entries, rules, target),
      hasOpeners: entries.some((e) => e.kind === "event" && e.type === "openers"),
    });
  }

  return { match, teams, innings, current: innings[innings.length - 1] ?? null, phase: phaseOf(innings) };
}

// ---------- access ----------

export type ScorerAccess = "ok" | "none" | "taken";

/** "ok" = this browser holds the lock. "taken" = it had a valid login, but another device took over since. */
export async function scorerAccess(code: string): Promise<ScorerAccess> {
  const store = await cookies();
  const sessionId = readScorerToken(store.get(scorerCookieName(code))?.value, code, process.env.SESSION_SECRET);
  if (!sessionId) return "none";
  const match = await loadMatchByCode(code);
  if (!match) return "none";
  const { data } = await serviceClient().from("match_secrets").select("scorer_session_id").eq("match_id", match.id).maybeSingle();
  return data?.scorer_session_id === sessionId ? "ok" : "taken";
}

// ---------- writes ----------

type Db = ReturnType<typeof serviceClient>;
const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

export async function insertEvent(db: Db, inningsId: string, seq: number, type: EventRow["type"], payload: Record<string, unknown> = {}) {
  const { error } = await db.from("match_events").insert({ innings_id: inningsId, seq, type, payload });
  fail(error);
}

export async function insertBall(db: Db, innings: InningsData, ball: BallInput) {
  const { state } = innings;
  const { error } = await db.from("balls").insert({
    innings_id: innings.id,
    seq: nextSeq(innings.entries),
    runs_bat: ball.runsBat,
    extra_type: ball.extraType,
    extra_runs: ball.extraRuns,
    wicket_type: ball.wicket?.type ?? null,
    dismissed_player_id: ball.wicket?.dismissed ?? null,
    fielder_id: ball.wicket?.fielder ?? null,
    striker_id: state.striker,
    non_striker_id: state.nonStriker,
    bowler_id: state.bowler,
  });
  fail(error);
}

/** Adds the next innings (1 or 2) with batting and bowling sides worked out from the toss. */
export async function createInnings(db: Db, data: ScorerData): Promise<void> {
  const { match } = data;
  const number = data.innings.length + 1;
  if (number > 2) return;
  const batting = number === 1 ? firstBattingTeam(match) : data.innings[0].bowlingTeamId;
  const bowling = batting === match.teamA.id ? match.teamB.id : match.teamA.id;
  const target = number === 2 ? data.innings[0].state.total + 1 : null;
  const { error } = await db
    .from("innings")
    .insert({ match_id: match.id, number, batting_team_id: batting, bowling_team_id: bowling, target, is_closed: false });
  fail(error);
}

/**
 * Brings the stored match and innings flags in line with the balls: closes an innings that has ended,
 * reopens one that undo brought back, and sets the match status and result. Safe to call after any change.
 */
export async function syncAfterChange(code: string): Promise<ScorerData | null> {
  const data = await loadScorerData(code);
  if (!data || !data.current) return data;
  const db = serviceClient();
  const { match, current, teams } = data;

  const shouldBeClosed = current.hasOpeners && current.state.isOver;
  if (current.isClosed !== shouldBeClosed) {
    fail((await db.from("innings").update({ is_closed: shouldBeClosed }).eq("id", current.id)).error);
  }

  let status: MatchSummary["status"] = match.status;
  let resultText: string | null = match.resultText;
  let winnerTeamId: string | null = null;
  let potmId: string | null = null;

  if (data.phase === "scoring") status = "live";
  else if (data.phase === "break") status = "innings_break";
  else if (data.phase === "done") {
    const [first, second] = data.innings;
    const names = { first: data.teams[first.battingTeamId].name, second: data.teams[second.battingTeamId].name };
    const result = matchResult(first.state, second.state, names, second.rules);
    status = "completed";
    resultText = result.text;
    winnerTeamId = result.winner === "first" ? first.battingTeamId : result.winner === "second" ? second.battingTeamId : null;
    potmId = playerOfTheMatch(
      matchPlayers({
        id: match.id,
        date: "",
        winnerTeamId,
        teams: Object.fromEntries(Object.values(teams).map((team) => [team.id, team.players.map((p) => p.id)])),
        innings: data.innings.map((i) => ({ battingTeamId: i.battingTeamId, bowlingTeamId: i.bowlingTeamId, entries: i.entries, rules: i.rules, target: i.target })),
      }),
      winnerTeamId,
    );
  }
  if (data.phase !== "done") resultText = null;

  if (status !== match.status || resultText !== match.resultText || potmId !== match.potmId) {
    fail((await db.from("matches").update({ status, result_text: resultText, winner_team_id: winnerTeamId, potm_player_id: potmId }).eq("id", match.id)).error);
  }
  return loadScorerData(code);
}
