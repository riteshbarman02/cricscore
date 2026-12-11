"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { setPlayerActive, updatePlayer } from "@/app/players/actions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { Player } from "@/lib/players";
import { PlayerForm } from "./player-form";

export function PlayerRow({ player, isAdmin }: { player: Player; isAdmin: boolean }) {
  const [editing, setEditing] = useState(false);
  const stopEditing = useCallback(() => setEditing(false), []);

  if (editing) {
    return (
      <li className="frame border-accent/60 p-4">
        <PlayerForm
          action={updatePlayer}
          player={player}
          submitLabel="Save"
          onSaved={stopEditing}
          onCancel={stopEditing}
        />
      </li>
    );
  }

  return (
    <li className={`frame flex flex-wrap items-center justify-between gap-3 px-3 py-3 ${player.is_active ? "" : "opacity-60"}`}>
      <div className="flex min-w-0 items-center gap-3">
        <Link href={`/players/${player.id}`} aria-label={`${player.name}'s profile`}>
          <Avatar src={player.photo_url} name={player.name} size={48} />
        </Link>
        <div className="min-w-0">
          <p className="font-medium">
          <Link href={`/players/${player.id}`} className="hover:text-accent">
            {player.name}
          </Link>
          {player.nickname ? <span className="ml-2 text-sm font-normal text-muted">&ldquo;{player.nickname}&rdquo;</span> : null}
        </p>
        <p className="text-sm text-muted">
          {player.role} · {player.batting_style ?? "RHB"} · bowling {player.bowling_style ?? "none"} · rating {player.skill_rating}
          {player.is_active ? "" : " · archived"}
        </p>
        </div>
      </div>
      {isAdmin ? (
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <form action={setPlayerActive}>
            <input type="hidden" name="id" value={player.id} />
            <input type="hidden" name="active" value={player.is_active ? "false" : "true"} />
            <Button type="submit" variant="ghost">
              {player.is_active ? "Archive" : "Restore"}
            </Button>
          </form>
        </div>
      ) : null}
    </li>
  );
}
