"use server";

import { revalidatePath } from "next/cache";
import { hashPassword } from "@/lib/admin-password";
import { isAdmin } from "@/lib/admin-auth";
import { generatePin, isMatchCode } from "@/lib/match-code";
import { serviceClient } from "@/lib/supabase/server";

export type AdminResult = { ok: true; pin?: string } | { ok: false; error: string };

async function findMatch(code: string) {
  if (!isMatchCode(code)) return null;
  const { data } = await serviceClient().from("matches").select("id").eq("public_code", code).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

/** Deletes the match with its innings, balls and events. The two teams and the players stay. */
export async function deleteMatch(code: string): Promise<AdminResult> {
  if (!(await isAdmin())) return { ok: false, error: "Log in as admin first." };
  const id = await findMatch(code);
  if (!id) return { ok: false, error: "Match not found" };
  const { error } = await serviceClient().from("matches").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** The PIN is stored scrambled and can't be read back, so the admin makes a new one. The old PIN stops working. */
export async function resetScorerPin(code: string): Promise<AdminResult> {
  if (!(await isAdmin())) return { ok: false, error: "Log in as admin first." };
  const id = await findMatch(code);
  if (!id) return { ok: false, error: "Match not found" };
  const pin = generatePin();
  const { error } = await serviceClient()
    .from("match_secrets")
    .update({ scorer_pin_hash: hashPassword(pin), pin_attempts: 0, pin_window_started_at: null })
    .eq("match_id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true, pin };
}
