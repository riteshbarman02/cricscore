"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hashPassword } from "@/lib/admin-password";
import { isAdmin } from "@/lib/admin-auth";
import { generateMatchCode, generatePin } from "@/lib/match-code";
import { parseSettings, rulesJson } from "@/lib/match-settings";
import { serviceClient } from "@/lib/supabase/server";

export type CreateMatchState = {
  error?: string;
  /** Shown once: the PIN is stored hashed and can't be read back. */
  created?: { code: string; pin: string; tossPending: boolean };
};

// The toss can be left for later (both fields empty): the scorer records it before the first ball.
const toss = z.object({
  teamAId: z.string().uuid(),
  teamBId: z.string().uuid(),
  tossWinnerId: z.string().uuid("Do the toss first").optional().or(z.literal("")),
  tossDecision: z.enum(["bat", "bowl"], { message: "Choose bat or bowl" }).optional().or(z.literal("")),
});

export async function createMatch(_previous: CreateMatchState, formData: FormData): Promise<CreateMatchState> {
  if (!(await isAdmin())) return { error: "Log in as admin first." };

  const settings = parseSettings(Object.fromEntries(formData));
  if (!settings.ok) return { error: settings.error };

  const tossResult = toss.safeParse(Object.fromEntries(formData));
  if (!tossResult.success) return { error: tossResult.error.issues[0]?.message ?? "Check the toss" };
  const { teamAId, teamBId } = tossResult.data;
  const tossWinnerId = tossResult.data.tossWinnerId || null;
  const tossDecision = tossResult.data.tossDecision || null;

  if (teamAId === teamBId) return { error: "Pick two different teams" };
  if (Boolean(tossWinnerId) !== Boolean(tossDecision)) return { error: "Finish the toss, or leave it for later" };
  if (tossWinnerId && tossWinnerId !== teamAId && tossWinnerId !== teamBId) return { error: "The toss winner must be one of the two teams" };

  const db = serviceClient();
  const { data: teams, error: teamsError } = await db
    .from("teams")
    .select("id, match_day_id")
    .in("id", [teamAId, teamBId]);
  if (teamsError) return { error: teamsError.message };
  if ((teams ?? []).length !== 2) return { error: "Those teams no longer exist. Reload the page." };
  if (teams![0].match_day_id !== teams![1].match_day_id) return { error: "Both teams must be from the same match day" };

  const pin = generatePin();
  let matchId: string | null = null;
  let code = "";

  // Codes are random, so a clash is very unlikely; retry a few times anyway.
  for (let attempt = 0; attempt < 5 && !matchId; attempt++) {
    code = generateMatchCode();
    const { data, error } = await db
      .from("matches")
      .insert({
        match_day_id: teams![0].match_day_id,
        team_a_id: teamAId,
        team_b_id: teamBId,
        overs: settings.data.overs,
        players_per_side: settings.data.playersPerSide,
        ball_type: settings.data.ballType,
        rules: rulesJson(settings.data),
        toss_winner_id: tossWinnerId,
        toss_decision: tossDecision,
        status: "scheduled",
        public_code: code,
      })
      .select("id")
      .single();
    if (data) matchId = data.id as string;
    else if (error?.code !== "23505") return { error: error?.message ?? "Could not create the match" };
  }
  if (!matchId) return { error: "Could not make a unique match code. Try again." };

  const { error: secretError } = await db
    .from("match_secrets")
    .insert({ match_id: matchId, scorer_pin_hash: hashPassword(pin) });
  if (secretError) {
    await db.from("matches").delete().eq("id", matchId);
    return { error: secretError.message };
  }

  revalidatePath("/", "layout");
  return { created: { code, pin, tossPending: !tossWinnerId } };
}
