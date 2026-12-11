import { z } from "zod";

export const ballTypes = ["tennis", "leather", "tape"] as const;

export type MatchSettings = {
  overs: number;
  playersPerSide: number;
  ballType: (typeof ballTypes)[number];
  widePenalty: number;
  noBallPenalty: number;
  freeHit: boolean;
  lastManStands: boolean;
  maxOversPerBowler: number | null;
  notes: string;
};

export const defaultSettings: MatchSettings = {
  overs: 6,
  playersPerSide: 8,
  ballType: "tennis",
  widePenalty: 1,
  noBallPenalty: 1,
  freeHit: true,
  lastManStands: false,
  maxOversPerBowler: null,
  notes: "",
};

const checkbox = z.preprocess((value) => value === "on" || value === "true" || value === true, z.boolean());

const emptyToNull = (value: unknown) => (value === "" || value === undefined || value === null ? null : value);

export const settingsSchema = z
  .object({
    overs: z.coerce.number().int("Overs must be a whole number").min(1, "At least 1 over").max(50, "At most 50 overs"),
    playersPerSide: z.coerce.number().int().min(2, "At least 2 players a side").max(15, "At most 15 players a side"),
    ballType: z.enum(ballTypes),
    widePenalty: z.coerce.number().int().min(0, "Wide runs are 0 to 5").max(5, "Wide runs are 0 to 5"),
    noBallPenalty: z.coerce.number().int().min(0, "No-ball runs are 0 to 5").max(5, "No-ball runs are 0 to 5"),
    freeHit: checkbox,
    lastManStands: checkbox,
    maxOversPerBowler: z.preprocess(
      emptyToNull,
      z.coerce.number().int().min(1, "Max overs per bowler is at least 1").max(50).nullable(),
    ),
    notes: z.string().trim().max(500, "House rules are too long (500 characters)").default(""),
  })
  .refine((s) => s.maxOversPerBowler === null || s.maxOversPerBowler <= s.overs, {
    message: "A bowler can't bowl more overs than the match has",
    path: ["maxOversPerBowler"],
  });

/** Returns clean settings, or the first problem as a message. */
export function parseSettings(input: unknown): { ok: true; data: MatchSettings } | { ok: false; error: string } {
  const result = settingsSchema.safeParse(input);
  if (!result.success) return { ok: false, error: result.error.issues[0]?.message ?? "Check the settings" };
  return { ok: true, data: result.data as MatchSettings };
}

/** The parts of the settings the scoring engine reads, plus the free-text house rules. */
export const rulesJson = (s: MatchSettings) => ({
  widePenalty: s.widePenalty,
  noBallPenalty: s.noBallPenalty,
  freeHit: s.freeHit,
  lastManStands: s.lastManStands,
  maxOversPerBowler: s.maxOversPerBowler,
  notes: s.notes,
});
