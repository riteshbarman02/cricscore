"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-auth";
import { parsePlayerForm } from "@/lib/players";
import { removeImage, uploadImage } from "@/lib/storage";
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

/** Saves, replaces or removes a player's photo according to what the form sent. Returns an error message, or null. */
async function applyPhoto(playerId: string, formData: FormData): Promise<string | null> {
  const photo = formData.get("photo");
  const db = serviceClient();
  if (photo instanceof File && photo.size > 0) {
    const result = await uploadImage(`players/${playerId}.jpg`, photo);
    if (result.error) return result.error;
    const { error } = await db.from("players").update({ photo_url: result.url }).eq("id", playerId);
    return error ? error.message : null;
  }
  if (formData.get("removePhoto") === "1") {
    await removeImage(`players/${playerId}.jpg`);
    const { error } = await db.from("players").update({ photo_url: null }).eq("id", playerId);
    return error ? error.message : null;
  }
  return null;
}

export async function addPlayer(_previous: PlayerFormState, formData: FormData): Promise<PlayerFormState> {
  if (!(await isAdmin())) return { error: "Log in as admin first." };
  const parsed = parsePlayerForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const { data, error } = await serviceClient().from("players").insert(toRow(parsed)).select("id").single();
  if (error || !data) return { error: error?.message ?? "Could not add the player." };
  const photoError = await applyPhoto(data.id as string, formData);
  revalidatePath("/players");
  // the player exists either way; say so if only the photo failed
  return photoError ? { error: `Player added, but the photo failed: ${photoError}` } : { saved: true };
}

export async function updatePlayer(_previous: PlayerFormState, formData: FormData): Promise<PlayerFormState> {
  if (!(await isAdmin())) return { error: "Log in as admin first." };
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing player" };
  const parsed = parsePlayerForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await serviceClient().from("players").update(toRow(parsed)).eq("id", id);
  if (error) return { error: error.message };
  const photoError = await applyPhoto(id, formData);
  revalidatePath("/players");
  revalidatePath(`/players/${id}`);
  return photoError ? { error: photoError } : { saved: true };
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
