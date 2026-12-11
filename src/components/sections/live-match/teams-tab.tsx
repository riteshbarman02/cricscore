import type { LiveSnapshot } from "@/lib/live-types";

export function TeamsTab({ snapshot }: { snapshot: LiveSnapshot }) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        {snapshot.teams.map((team) => (
          <section key={team.id} className="frame p-4">
            <div className="mb-3 h-1 w-12 rounded-full" style={{ background: team.color }} />
            <h2 className="font-serif text-2xl leading-tight">{team.name}</h2>
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.1em] text-faint">{team.players.length} players</p>
            <ul className="space-y-1.5 text-[0.95rem]">
              {team.players.map((player) => (
                <li key={player.id}>{player.name}</li>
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
        {snapshot.tossText ? <p className="mt-3 text-sm text-muted">{snapshot.tossText}</p> : null}
      </section>
    </div>
  );
}
