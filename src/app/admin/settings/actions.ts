"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-auth";
import { clearTeamLogo, saveTeamLogo, type TeamSide } from "@/lib/team-logos";

export type TeamLogoState = { error?: string; saved?: boolean };

/** Sets, replaces or removes the picture for Team A or Team B. It is used in every match. */
export async function updateTeamLogo(_previous: TeamLogoState, formData: FormData): Promise<TeamLogoState> {
  if (!(await isAdmin())) return { error: "Log in as admin first." };

  const side = formData.get("side");
  if (side !== "a" && side !== "b") return { error: "Unknown team." };
  const teamSide: TeamSide = side;

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const result = await saveTeamLogo(teamSide, photo);
    if (result.error) return { error: result.error };
  } else if (formData.get("removePhoto") === "1") {
    await clearTeamLogo(teamSide);
  } else {
    return { error: "Take or upload a photo first." };
  }

  // team pictures appear on the home page, the live pages and the match list
  revalidatePath("/", "layout");
  return { saved: true };
}
