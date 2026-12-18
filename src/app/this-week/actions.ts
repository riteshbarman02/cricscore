"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isAdmin } from "@/lib/admin-auth";
import { serviceClient } from "@/lib/supabase/server";

export type WeekFormState = { error?: string; saved?: boolean };

const notAdmin: WeekFormState = { error: "Log in as admin first." };

const matchDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date").optional().or(z.literal("")),
  venue: z.string().trim().max(80, "Venue is too long").default(""),
});

export async function createMatchDay(_previous: WeekFormState, formData: FormData): Promise<WeekFormState> {
  if (!(await isAdmin())) return notAdmin;
  const parsed = matchDaySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };

  const row: { date?: string; venue: string | null } = { venue: parsed.data.venue || null };
  if (parsed.data.date) row.date = parsed.data.date;

  const { error } = await serviceClient().from("match_days").insert(row);
  if (error) return { error: error.message };
  revalidatePath("/this-week");
  return { saved: true };
}

const attendanceSchema = z.object({
  matchDayId: z.string().uuid(),
  present: z.array(z.string().uuid()),
});

export async function saveAttendance(_previous: WeekFormState, formData: FormData): Promise<WeekFormState> {
  if (!(await isAdmin())) return notAdmin;
  const parsed = attendanceSchema.safeParse({
    matchDayId: formData.get("matchDayId"),
    present: formData.getAll("present"),
  });
  if (!parsed.success) return { error: "Check the attendance" };

  const db = serviceClient();
  const { data: active, error: activeError } = await db.from("players").select("id").eq("is_active", true);
  if (activeError) return { error: activeError.message };

  const present = new Set(parsed.data.present);
  const rows = (active ?? []).map((p) => ({
    match_day_id: parsed.data.matchDayId,
    player_id: p.id as string,
    status: present.has(p.id as string) ? "in" : "out",
  }));
  const { error } = await db.from("attendance").upsert(rows, { onConflict: "match_day_id,player_id" });
  if (error) return { error: error.message };
  revalidatePath("/this-week");
  return { saved: true };
}

const teamsSchema = z.object({
  matchDayId: z.string().uuid(),
  nameA: z.string().trim().min(1, "Name team A").max(30),
  nameB: z.string().trim().min(1, "Name team B").max(30),
  teamA: z.array(z.string().uuid()).min(1, "Team A has no players"),
  teamB: z.array(z.string().uuid()).min(1, "Team B has no players"),
  captainA: z.string().uuid().optional().or(z.literal("")),
  captainB: z.string().uuid().optional().or(z.literal("")),
});

const colors = { A: "#2fb8f0", B: "#f6b04a" };

function parseIds(value: FormDataEntryValue | null): unknown {
  try {
    return JSON.parse(String(value ?? "[]"));
  } catch {
    return null;
  }
}

export async function confirmTeams(_previous: WeekFormState, formData: FormData): Promise<WeekFormState> {
  if (!(await isAdmin())) return notAdmin;
  const parsed = teamsSchema.safeParse({
    matchDayId: formData.get("matchDayId"),
    nameA: formData.get("nameA"),
    nameB: formData.get("nameB"),
    teamA: parseIds(formData.get("teamA")),
    teamB: parseIds(formData.get("teamB")),
    captainA: formData.get("captainA") ?? "",
    captainB: formData.get("captainB") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the teams" };
  const { matchDayId, nameA, nameB, teamA, teamB } = parsed.data;
  // A captain must be on that team; otherwise the highest-rated player is used.
  const chosenA = parsed.data.captainA && teamA.includes(parsed.data.captainA) ? parsed.data.captainA : null;
  const chosenB = parsed.data.captainB && teamB.includes(parsed.data.captainB) ? parsed.data.captainB : null;
  if (nameA.toLowerCase() === nameB.toLowerCase()) return { error: "The two teams need different names" };

  const all = [...teamA, ...teamB];
  if (new Set(all).size !== all.length) return { error: "A player is on both teams" };

  const db = serviceClient();
  const { data: found, error: playersError } = await db
    .from("players")
    .select("id, skill_rating")
    .in("id", all);
  if (playersError) return { error: playersError.message };
  if ((found ?? []).length !== all.length) return { error: "Some players no longer exist. Reload the page." };
  const rating = new Map((found ?? []).map((p) => [p.id as string, Number(p.skill_rating)]));

  // Replace this week's teams, unless a match already uses them.
  const { data: existing, error: existingError } = await db.from("teams").select("id").eq("match_day_id", matchDayId);
  if (existingError) return { error: existingError.message };
  const existingIds = (existing ?? []).map((t) => t.id as string);
  if (existingIds.length) {
    const { data: used, error: usedError } = await db
      .from("matches")
      .select("id")
      .or(`team_a_id.in.(${existingIds.join(",")}),team_b_id.in.(${existingIds.join(",")})`)
      .limit(1);
    if (usedError) return { error: usedError.message };
    if (used?.length) {
      // A match uses these teams, so the players can't change. The names can: matches read them live.
      const { data: current, error: currentError } = await db
        .from("teams")
        .select("id, color, team_players(player_id)")
        .in("id", existingIds);
      if (currentError) return { error: currentError.message };
      const rows = (current ?? []) as unknown as { id: string; color: string; team_players: { player_id: string }[] }[];
      const same = (ids: string[], color: string) => {
        const row = rows.find((r) => r.color === color);
        const have = new Set(row?.team_players.map((p) => p.player_id));
        return row && have.size === ids.length && ids.every((id) => have.has(id)) ? row : null;
      };
      const rowA = same(teamA, colors.A);
      const rowB = same(teamB, colors.B);
      if (!rowA || !rowB) return { error: "A match already uses these teams, so the players can't be changed. You can still rename them." };
      const renamed = await Promise.all([
        db.from("teams").update({ name: nameA, ...(chosenA ? { captain_id: chosenA } : {}) }).eq("id", rowA.id),
        db.from("teams").update({ name: nameB, ...(chosenB ? { captain_id: chosenB } : {}) }).eq("id", rowB.id),
      ]);
      const failed = renamed.find((r) => r.error);
      if (failed?.error) return { error: failed.error.message };
      revalidatePath("/", "layout");
      return { saved: true };
    }
    const { error: deleteError } = await db.from("teams").delete().in("id", existingIds);
    if (deleteError) return { error: deleteError.message };
  }

  const side = (name: string, color: string, ids: string[], chosen: string | null) => {
    const captain = chosen ?? [...ids].sort((a, b) => (rating.get(b) ?? 0) - (rating.get(a) ?? 0))[0] ?? null;
    return {
      name,
      color,
      captain_id: captain,
      rating_total: ids.reduce((sum, id) => sum + (rating.get(id) ?? 0), 0),
      match_day_id: matchDayId,
    };
  };

  const { data: created, error: createError } = await db
    .from("teams")
    .insert([side(nameA, colors.A, teamA, chosenA), side(nameB, colors.B, teamB, chosenB)])
    .select("id, name");
  if (createError || !created) return { error: createError?.message ?? "Could not save the teams" };

  const idA = created.find((t) => t.name === nameA)?.id as string | undefined;
  const idB = created.find((t) => t.name === nameB)?.id as string | undefined;
  if (!idA || !idB) return { error: "Could not save the teams" };

  const members = [
    ...teamA.map((player_id) => ({ team_id: idA, player_id })),
    ...teamB.map((player_id) => ({ team_id: idB, player_id })),
  ];
  const { error: memberError } = await db.from("team_players").insert(members);
  if (memberError) return { error: memberError.message };

  revalidatePath("/", "layout");
  return { saved: true };
}
