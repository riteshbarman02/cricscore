import type { Player } from "@/lib/players";
import type { ConfirmedTeam } from "@/lib/this-week";

export function ConfirmedTeams({ teams, players }: { teams: ConfirmedTeam[]; players: Player[] }) {
  const byId = new Map(players.map((p) => [p.id, p]));

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {teams.map((team) => (
        <section key={team.id} className="rounded-lg border border-border bg-card p-3" style={{ borderTopColor: team.color, borderTopWidth: 4 }}>
          <h3 className="font-medium">{team.name}</h3>
          <p className="mb-2 text-sm text-muted">
            {team.playerIds.length} players · rating {team.ratingTotal}
          </p>
          <ul className="space-y-1 text-sm">
            {team.playerIds.map((id) => {
              const player = byId.get(id);
              return (
                <li key={id}>
                  {player?.name ?? "Unknown player"}
                  {id === team.captainId ? <span className="ml-2 text-xs font-medium text-accent">C</span> : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
