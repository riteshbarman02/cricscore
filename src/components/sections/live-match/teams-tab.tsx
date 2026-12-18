import { Avatar } from "@/components/ui/avatar";
import { TeamLogo } from "@/components/ui/team-logo";
import type { LiveSnapshot } from "@/lib/live-types";

export function TeamsTab({ snapshot }: { snapshot: LiveSnapshot }) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        {snapshot.teams.map((team, index) => (
          <section key={team.id} className="frame p-4">
            <div className="mb-4 flex items-center gap-3">
              <TeamLogo side={index === 0 ? "A" : "B"} name={team.name} src={team.logoUrl} color={team.color} size={52} />
              <div>
                <h2 className="text-xl font-extrabold leading-tight">{team.name}</h2>
                <p className="text-xs font-medium uppercase tracking-wide text-faint">{team.players.length} players</p>
              </div>
            </div>
            <ul className="grid gap-2 text-[0.95rem]">
              {team.players.map((player) => (
                <li key={player.id} className="flex items-center gap-3">
                  <Avatar src={player.photoUrl} name={player.name} size={36} />
                  {player.name}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className="frame p-4">
        <h2 className="mb-2 font-serif text-xl">Rules</h2>
        <ul className="flex flex-wrap gap-2">
          {[
            `${snapshot.settings.overs} overs`,
            `${snapshot.settings.playersPerSide} a side`,
            `${snapshot.ballType} ball`,
            `wide ${snapshot.settings.widePenalty}`,
            `no-ball ${snapshot.settings.noBallPenalty}`,
            snapshot.settings.freeHit ? "free hit" : "no free hit",
            snapshot.settings.lastManStands ? "last man stands" : null,
            snapshot.settings.maxOversPerBowler ? `max ${snapshot.settings.maxOversPerBowler} overs a bowler` : null,
          ]
            .filter((rule): rule is string => Boolean(rule))
            .map((rule) => (
              <li key={rule} className="chip">
                {rule}
              </li>
            ))}
        </ul>
        {snapshot.notes ? <p className="mt-3 text-sm text-muted">House rules: {snapshot.notes}</p> : null}
        <p className="mt-3 text-sm text-muted">{snapshot.tossText ?? "The toss has not been done yet."}</p>
      </section>
    </div>
  );
}
