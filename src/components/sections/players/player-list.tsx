import { addPlayer } from "@/app/players/actions";
import { InfoCard } from "@/components/ui/info-card";
import { isAdmin } from "@/lib/admin-auth";
import type { Player } from "@/lib/players";
import { serviceClient } from "@/lib/supabase/server";
import { PlayerForm } from "./player-form";
import { PlayerRow } from "./player-row";

export async function PlayerList() {
  const admin = await isAdmin();
  const { data, error } = await serviceClient()
    .from("players")
    .select("id, name, nickname, role, skill_rating, batting_style, bowling_style, is_active, photo_url")
    .order("is_active", { ascending: false })
    .order("name");

  if (error) return <InfoCard title="Players">Could not load players: {error.message}</InfoCard>;

  const players = (data ?? []) as Player[];
  const active = players.filter((p) => p.is_active).length;

  return (
    <div className="space-y-6">
      {admin ? (
        <InfoCard title="Add a player">
          <PlayerForm action={addPlayer} submitLabel="Add player" />
        </InfoCard>
      ) : null}

      <section>
        <h2 className="mb-2 font-medium">
          Player pool <span className="text-sm font-normal text-muted">({active} active)</span>
        </h2>
        {players.length === 0 ? (
          <p className="text-sm text-muted">No players yet.{admin ? " Add the first one above." : ""}</p>
        ) : (
          <ul className="space-y-2">
            {players.map((player) => (
              <PlayerRow key={player.id} player={player} isAdmin={admin} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
