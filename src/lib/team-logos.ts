import "server-only";
import { connection } from "next/server";
import { IMAGE_BUCKET, publicUrl, removeImage, uploadImage, type UploadResult } from "@/lib/storage";
import { serviceClient } from "@/lib/supabase/server";

/** Team A and Team B are the two sides of every match; their pictures are set once and used each week. */
export type TeamSide = "a" | "b";

export type TeamLogos = { a: string | null; b: string | null };

let cache: { at: number; value: TeamLogos } | null = null;
const TTL_MS = 30_000;

const path = (side: TeamSide) => `teams/${side}.jpg`;

/** The picture for each side, or null where none was uploaded (the app then shows a placeholder). */
export async function loadTeamLogos(): Promise<TeamLogos> {
  await connection(); // request-time only: the cache below reads the clock
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;

  const value: TeamLogos = { a: null, b: null };
  const { data, error } = await serviceClient().storage.from(IMAGE_BUCKET).list("teams");
  if (!error) {
    for (const file of data ?? []) {
      const side = file.name === "a.jpg" ? "a" : file.name === "b.jpg" ? "b" : null;
      if (side) value[side] = publicUrl(`teams/${file.name}`, file.updated_at ?? file.created_at ?? "1");
    }
  }
  cache = { at: Date.now(), value };
  return value;
}

export async function saveTeamLogo(side: TeamSide, file: File): Promise<UploadResult> {
  const result = await uploadImage(path(side), file);
  cache = null;
  return result;
}

export async function clearTeamLogo(side: TeamSide): Promise<void> {
  await removeImage(path(side));
  cache = null;
}
