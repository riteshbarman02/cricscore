import type { Player } from "@/lib/players";
import type { ConfirmedTeam } from "@/lib/this-week";

export function ConfirmedTeams({ teams, players }: { teams: ConfirmedTeam[]; players: Player[] }) {
  const byId = new Map(players.map((p) => [p.id, p]));

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {teams.map((team) => (
        <section key={team.id} className="frame p-4">
          <div className="mb-3 h-1 w-12 rounded-full" style={{ background: team.color }} />
          <h3 className="font-serif text-2xl leading-tight">{team.name}</h3>
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.1em] text-faint">
            {team.playerIds.length} players · rating {team.ratingTotal}
          </p>
          <ul className="space-y-1.5 text-[0.95rem]">
            {team.playerIds.map((id) => {
              const player = byId.get(id);
              return (
                <li key={id} className="flex items-center gap-2">
                  {player?.name ?? "Unknown player"}
                  {id === team.captainId ? <span className="badge">C</span> : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
