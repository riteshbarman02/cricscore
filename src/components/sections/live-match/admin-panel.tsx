import { isAdmin } from "@/lib/admin-auth";
import { loadMatchByCode } from "@/lib/match";
import { isMatchCode } from "@/lib/match-code";
import { AdminTools } from "./admin-tools";

/** Shown under the live match, to the admin only. */
export async function AdminPanel({ code }: { code: string }) {
  if (!isMatchCode(code) || !(await isAdmin())) return null;
  const match = await loadMatchByCode(code);
  if (!match) return null;
  return <AdminTools code={code} teams={`${match.teamA.name} vs ${match.teamB.name}`} />;
}
