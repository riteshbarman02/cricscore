"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-auth";
import { parsePlayerForm } from "@/lib/players";
import { serviceClient } from "@/lib/supabase/server";

export type PlayerFormState = { error?: string; saved?: boolean };

const toRow = (data: ReturnType<typeof parsePlayerForm> & { ok: true }) => ({
  name: data.data.name,
  nickname: data.data.nickname || null,
  role: data.data.role,
  skill_rating: data.data.skill_rating,
  batting_style: data.data.batting_style,
  bowling_style: data.data.bowling_style,
});

export async function addPlayer(_previous: PlayerFormState, formData: FormData): Promise<PlayerFormState> {
  if (!(await isAdmin())) return { error: "Log in as admin first." };
  const parsed = parsePlayerForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await serviceClient().from("players").insert(toRow(parsed));
  if (error) return { error: error.message };
  revalidatePath("/players");
  return { saved: true };
}

export async function updatePlayer(_previous: PlayerFormState, formData: FormData): Promise<PlayerFormState> {
  if (!(await isAdmin())) return { error: "Log in as admin first." };
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing player" };
  const parsed = parsePlayerForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await serviceClient().from("players").update(toRow(parsed)).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/players");
  return { saved: true };
}

/** Archive (or bring back) a player. Their history stays, they just leave the weekly pool. */
export async function setPlayerActive(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  if (!id) return;
  await serviceClient().from("players").update({ is_active: active }).eq("id", id);
  revalidatePath("/players");
}
