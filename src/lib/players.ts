import { z } from "zod";

export const playerRoles = ["batter", "bowler", "all-rounder", "keeper"] as const;
export const battingStyles = ["RHB", "LHB"] as const;
export const bowlingStyles = ["none", "pace", "spin"] as const;

export type Player = {
  id: string;
  name: string;
  nickname: string | null;
  role: (typeof playerRoles)[number];
  skill_rating: number;
  batting_style: (typeof battingStyles)[number] | null;
  bowling_style: (typeof bowlingStyles)[number] | null;
  is_active: boolean;
  photo_url: string | null;
};

export const playerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60, "Name is too long"),
  nickname: z.string().trim().max(40, "Nickname is too long").default(""),
  role: z.enum(playerRoles),
  skill_rating: z.coerce.number().min(1, "Rating is 1 to 10").max(10, "Rating is 1 to 10"),
  batting_style: z.enum(battingStyles).default("RHB"),
  bowling_style: z.enum(bowlingStyles).default("none"),
});

export type PlayerInput = z.infer<typeof playerSchema>;

/** Returns the clean database fields, or the first problem as a message. */
export function parsePlayerForm(formData: FormData): { ok: true; data: PlayerInput } | { ok: false; error: string } {
  const result = playerSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) return { ok: false, error: result.error.issues[0]?.message ?? "Check the form" };
  return { ok: true, data: result.data };
}
