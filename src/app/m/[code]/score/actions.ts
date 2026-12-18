"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { verifyPassword } from "@/lib/admin-password";
import { isAdmin } from "@/lib/admin-auth";
import { isMatchCode } from "@/lib/match-code";
import { createLimiter } from "@/lib/rate-limit";
import { validateBall } from "@/lib/scoring/engine";
import { lastUndoable, nextSeq } from "@/lib/scoring/entries";
import { createInnings, insertBall, insertEvent, loadScorerData, scorerAccess, syncAfterChange, type ScorerData } from "@/lib/scorer";
import { SCORER_MAX_AGE_SECONDS, scorerCookieName, signScorerToken } from "@/lib/scorer-session";
import { serviceClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; error: string };

const ok: ActionResult = { ok: true };
const no = (error: string): ActionResult => ({ ok: false, error });

// 5 PIN attempts per minute for each address and match
const pinLimiter = createLimiter(5, 60_000);

async function startSession(code: string, matchId: string) {
  const sessionId = randomUUID();
  const db = serviceClient();
  const { error } = await db
    .from("match_secrets")
    .update({ scorer_session_id: sessionId })
    .eq("match_id", matchId);
  if (error) throw new Error(error.message);
  const store = await cookies();
  store.set(scorerCookieName(code), signScorerToken(code, sessionId, process.env.SESSION_SECRET ?? ""), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SCORER_MAX_AGE_SECONDS,
  });
}

const refresh = (code: string) => {
  revalidatePath(`/m/${code}/score`);
  revalidatePath(`/m/${code}`);
};

/** Entering the PIN takes over scoring. Any other device that was scoring becomes read-only. */
export async function unlockWithPin(code: string, pin: string): Promise<ActionResult> {
  if (!isMatchCode(code)) return no("Unknown match");
  if (!/^\d{4}$/.test(pin)) return no("The PIN is 4 digits");

  const address = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const attempt = pinLimiter.check(`${address}:${code}`);
  if (!attempt.ok) return no(`Too many attempts. Try again in ${attempt.retryAfterSeconds}s.`);

  const data = await loadScorerData(code);
  if (!data) return no("Unknown match");
  const { data: secret } = await serviceClient()
    .from("match_secrets")
    .select("scorer_pin_hash")
    .eq("match_id", data.match.id)
    .maybeSingle();
  if (!verifyPassword(pin, secret?.scorer_pin_hash)) return no("Wrong PIN");

  pinLimiter.reset(`${address}:${code}`);
  await startSession(code, data.match.id);
  refresh(code);
  return ok;
}

/** The admin can score any match without the PIN. */
export async function unlockAsAdmin(code: string): Promise<ActionResult> {
  if (!isMatchCode(code)) return no("Unknown match");
  if (!(await isAdmin())) return no("Log in as admin first.");
  const data = await loadScorerData(code);
  if (!data) return no("Unknown match");
  await startSession(code, data.match.id);
  refresh(code);
  return ok;
}

/** Runs a scoring change for the device that holds the lock, then re-syncs match status and result. */
async function withScorer(code: string, change: (data: ScorerData, db: ReturnType<typeof serviceClient>) => Promise<string | void>): Promise<ActionResult> {
  if (!isMatchCode(code)) return no("Unknown match");
  const access = await scorerAccess(code);
  if (access === "taken") return no("Another device took over scoring.");
  if (access !== "ok") return no("Enter the PIN first.");

  try {
    const data = await loadScorerData(code);
    if (!data) return no("Unknown match");
    const problem = await change(data, serviceClient());
    if (problem) return no(problem);
    await syncAfterChange(code);
    refresh(code);
    return ok;
  } catch (error) {
    // a clash on the ball number means the same tap arrived twice: nothing was duplicated
    const message = error instanceof Error ? error.message : "Something went wrong";
    return no(/duplicate key/i.test(message) ? "That ball was already recorded. Reloaded the latest score." : message);
  }
}

const ids = {
  player: z.string().uuid(),
};

const wicketTypes = [
  "bowled", "caught", "lbw", "run_out", "stumped", "hit_wicket", "caught_bowled",
  "retired_hurt", "retired_out", "obstructing", "timed_out",
] as const;

const ballSchema = z.object({
  runsBat: z.number().int().min(0).max(7),
  extraType: z.enum(["none", "wide", "no_ball", "bye", "leg_bye", "penalty"]),
  extraRuns: z.number().int().min(0).max(12),
  wicket: z
    .object({ type: z.enum(wicketTypes), dismissed: ids.player, fielder: ids.player.optional() })
    .optional(),
});

export type BallPayload = z.input<typeof ballSchema>;

export async function recordBall(code: string, ball: BallPayload): Promise<ActionResult> {
  const parsed = ballSchema.safeParse(ball);
  if (!parsed.success) return no("That ball is not valid");
  return withScorer(code, async (data, db) => {
    const current = data.current;
    if (!current || data.phase !== "scoring") return "There is no innings in progress";
    const bowlers = new Set(data.teams[current.bowlingTeamId].players.map((p) => p.id));
    if (parsed.data.wicket?.fielder && !bowlers.has(parsed.data.wicket.fielder)) return "The fielder must be on the bowling team";
    const problem = validateBall(current.state, parsed.data, current.rules);
    if (problem) return problem;
    await insertBall(db, current, parsed.data);
  });
}

/** Records the toss for a match that was created without one. Allowed until the first innings starts. */
export async function recordToss(code: string, toss: { winnerId: string; decision: "bat" | "bowl" }): Promise<ActionResult> {
  const parsed = z.object({ winnerId: ids.player, decision: z.enum(["bat", "bowl"]) }).safeParse(toss);
  if (!parsed.success) return no("Choose who won the toss and bat or bowl");
  return withScorer(code, async (data, db) => {
    if (data.innings.length > 0) return "The match has started, so the toss can't change";
    const { teamA, teamB } = data.match;
    if (parsed.data.winnerId !== teamA.id && parsed.data.winnerId !== teamB.id) return "The toss winner must be one of the two teams";
    const { error } = await db.from("matches").update({ toss_winner_id: parsed.data.winnerId, toss_decision: parsed.data.decision }).eq("id", data.match.id);
    if (error) return error.message;
  });
}

export async function setOpeners(code: string, openers: { striker: string; nonStriker: string; bowler: string }): Promise<ActionResult> {
  const parsed = z.object({ striker: ids.player, nonStriker: ids.player, bowler: ids.player }).safeParse(openers);
  if (!parsed.success) return no("Pick both batters and the bowler");
  const { striker, nonStriker, bowler } = parsed.data;
  if (striker === nonStriker) return no("The two batters must be different");

  return withScorer(code, async (initial, db) => {
    let data = initial;
    if (!data.match.tossWinnerId || !data.match.tossDecision) return "Record the toss first";
    if (data.phase !== "setup") return "This innings has already started";
    if (!data.current) {
      await createInnings(db, data);
      data = (await loadScorerData(code)) as ScorerData;
    }
    const current = data.current;
    if (!current) return "Could not start the innings";
    const batters = new Set(data.teams[current.battingTeamId].players.map((p) => p.id));
    const bowlers = new Set(data.teams[current.bowlingTeamId].players.map((p) => p.id));
    if (!batters.has(striker) || !batters.has(nonStriker)) return "Both batters must be on the batting team";
    if (!bowlers.has(bowler)) return "The bowler must be on the bowling team";
    await insertEvent(db, current.id, nextSeq(current.entries), "openers", { striker, nonStriker, bowler });
  });
}

export async function startSecondInnings(code: string): Promise<ActionResult> {
  return withScorer(code, async (data, db) => {
    if (data.phase !== "break") return "The first innings is not finished";
    await createInnings(db, data);
  });
}

export async function chooseBatter(code: string, playerId: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(playerId).success) return no("Pick a batter");
  return withScorer(code, async (data, db) => {
    const current = data.current;
    if (!current || data.phase !== "scoring" || !current.state.needsNewBatter) return "No new batter is needed";
    if (!data.teams[current.battingTeamId].players.some((p) => p.id === playerId)) return "That player is not on the batting team";
    const { state } = current;
    if (playerId === state.striker || playerId === state.nonStriker) return "That batter is already at the crease";
    if (state.batting.find((b) => b.playerId === playerId)?.out) return "That batter is already out";
    await insertEvent(db, current.id, nextSeq(current.entries), "new_batter", { playerId });
  });
}

export async function chooseBowler(code: string, playerId: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(playerId).success) return no("Pick a bowler");
  return withScorer(code, async (data, db) => {
    const current = data.current;
    if (!current || data.phase !== "scoring") return "There is no innings in progress";
    if (!data.teams[current.bowlingTeamId].players.some((p) => p.id === playerId)) return "That player is not on the bowling team";
    const { state, rules } = current;
    if (state.legalBalls > 0 && state.legalBalls % 6 === 0 && state.lastOverBowler === playerId) {
      return "The same bowler can't bowl two overs in a row";
    }
    const line = state.bowling.find((b) => b.playerId === playerId);
    if (rules.maxOversPerBowler !== null && line && line.legalBalls >= rules.maxOversPerBowler * 6) {
      return "That bowler has bowled the maximum overs";
    }
    await insertEvent(db, current.id, nextSeq(current.entries), "new_bowler", { playerId });
  });
}

export async function swapStrike(code: string): Promise<ActionResult> {
  return withScorer(code, async (data, db) => {
    const current = data.current;
    if (!current || data.phase !== "scoring") return "There is no innings in progress";
    await insertEvent(db, current.id, nextSeq(current.entries), "swap_strike");
  });
}

export async function endInnings(code: string): Promise<ActionResult> {
  return withScorer(code, async (data, db) => {
    const current = data.current;
    if (!current || data.phase !== "scoring") return "There is no innings in progress";
    await insertEvent(db, current.id, nextSeq(current.entries), "innings_end");
  });
}

/** Removes the newest ball or event (but never the openers), then everything is recomputed. */
export async function undoLast(code: string): Promise<ActionResult> {
  return withScorer(code, async (data, db) => {
    const current = data.current;
    if (!current || !current.hasOpeners) return "Nothing to undo";
    const last = lastUndoable(current.entries);
    if (!last) return "Nothing to undo";
    const table = last.kind === "ball" ? "balls" : "match_events";
    const { error } = await db.from(table).delete().eq("innings_id", current.id).eq("seq", last.seq);
    if (error) return error.message;
  });
}
