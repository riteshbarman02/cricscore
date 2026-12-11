"use client";

import { Sheet } from "@/components/ui/sheet";

export type PickablePlayer = { id: string; name: string; note?: string; disabled?: boolean };

type PlayerSheetProps = {
  open: boolean;
  title: string;
  players: PickablePlayer[];
  pending: boolean;
  error: string | null;
  onPick: (id: string) => void;
  onClose?: () => void;
};

export function PlayerSheet({ open, title, players, pending, error, onPick, onClose }: PlayerSheetProps) {
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      {players.length === 0 ? <p className="text-sm text-muted">No players to pick from.</p> : null}
      <ul className="grid gap-2">
        {players.map((player) => (
          <li key={player.id}>
            <button
              type="button"
              disabled={pending || player.disabled}
              onClick={() => onPick(player.id)}
              className="flex min-h-12 w-full items-center justify-between gap-3 rounded-md border border-border-strong bg-input px-4 text-left font-medium enabled:hover:border-accent disabled:opacity-45"
            >
              <span>{player.name}</span>
              {player.note ? <span className="font-mono text-xs text-faint">{player.note}</span> : null}
            </button>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </Sheet>
  );
}
