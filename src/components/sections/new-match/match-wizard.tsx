import Link from "next/link";
import { InfoCard } from "@/components/ui/info-card";
import { isAdmin } from "@/lib/admin-auth";
import { loadThisWeek } from "@/lib/this-week";
import { WizardClient } from "./wizard-client";

export async function MatchWizard() {
  if (!(await isAdmin())) {
    return (
      <InfoCard title="Admin only">
        <Link href="/admin/login" className="text-accent underline">
          Log in
        </Link>{" "}
        to create a match.
      </InfoCard>
    );
  }

  const { matchDay, players, teams } = await loadThisWeek();

  if (!matchDay || teams.length < 2) {
    return (
      <InfoCard title="Confirm this week's teams first">
        A match needs two confirmed teams.{" "}
        <Link href="/this-week" className="text-accent underline">
          Go to This week
        </Link>{" "}
        to take attendance and shuffle.
      </InfoCard>
    );
  }

  const names = new Map(players.map((p) => [p.id, p.name]));
  const toTeam = (team: (typeof teams)[number]) => ({
    id: team.id,
    name: team.name,
    color: team.color,
    playerCount: team.playerIds.length,
    players: team.playerIds.map((id) => names.get(id) ?? "Unknown"),
  });

  return <WizardClient teamA={toTeam(teams[0])} teamB={toTeam(teams[1])} />;
}
