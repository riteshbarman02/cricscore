import Link from "next/link";
import { InfoCard } from "@/components/ui/info-card";
import { isAdmin } from "@/lib/admin-auth";
import { loadThisWeek } from "@/lib/this-week";
import { AttendanceForm } from "./attendance-form";
import { ConfirmedTeams } from "./confirmed-teams";
import { MatchDayForm } from "./match-day-form";
import { TeamBuilder } from "./team-builder";

const formatDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" });

export async function TeamShuffle() {
  const admin = await isAdmin();
  const { matchDay, players, presentIds, teams, history } = await loadThisWeek();

  if (!matchDay) {
    return admin ? (
      <InfoCard title="Start the first match day">
        <MatchDayForm label="Start match day" />
      </InfoCard>
    ) : (
      <InfoCard title="This week">No match day has been set up yet.</InfoCard>
    );
  }

  const attendees = players
    .filter((p) => presentIds.includes(p.id))
    .map((p) => ({ id: p.id, name: p.name, role: p.role, rating: p.skill_rating }));

  const initial =
    teams.length === 2
      ? { nameA: teams[0].name, nameB: teams[1].name, teamA: teams[0].playerIds, teamB: teams[1].playerIds, captainA: teams[0].captainId, captainB: teams[1].captainId }
      : null;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">
        {formatDate(matchDay.date)}
        {matchDay.venue ? ` · ${matchDay.venue}` : ""}
      </p>

      {teams.length > 0 ? (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl">Teams</h2>
            {admin && teams.length === 2 ? (
              <Link
                href="/matches/new"
                className="inline-flex min-h-11 items-center rounded-md border border-transparent bg-[var(--btn-bg)] px-4 py-2 text-[0.95rem] font-semibold text-[var(--btn-fg)]"
              >
                Create match
              </Link>
            ) : null}
          </div>
          <ConfirmedTeams teams={teams} players={players} />
        </section>
      ) : (
        <p className="text-sm text-muted">Teams have not been confirmed yet.</p>
      )}

      {admin ? (
        <>
          <InfoCard title="1. Who is playing?">
            <AttendanceForm
              matchDayId={matchDay.id}
              players={players.map((p) => ({ id: p.id, name: p.name, role: p.role, rating: p.skill_rating }))}
              presentIds={presentIds}
            />
          </InfoCard>

          <InfoCard title="2. Shuffle into two teams">
            <TeamBuilder
              key={`${matchDay.id}:${attendees.map((a) => a.id).join(",")}`}
              matchDayId={matchDay.id}
              attendees={attendees}
              everyone={players.map((p) => ({ id: p.id, name: p.name, role: p.role, rating: p.skill_rating }))}
              history={history}
              initial={initial}
            />
          </InfoCard>

          <InfoCard title="Next week">
            <MatchDayForm label="Start a new match day" />
          </InfoCard>
        </>
      ) : null}
    </div>
  );
}
