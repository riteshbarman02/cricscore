"use client";

import { startTransition, useActionState, useState } from "react";
import { saveAttendance, type WeekFormState } from "@/app/this-week/actions";
import { Button } from "@/components/ui/button";

type AttendancePlayer = { id: string; name: string; role: string; rating: number };

type AttendanceFormProps = {
  matchDayId: string;
  players: AttendancePlayer[];
  presentIds: string[];
};

export function AttendanceForm({ matchDayId, players, presentIds }: AttendanceFormProps) {
  const [state, formAction, pending] = useActionState<WeekFormState, FormData>(saveAttendance, {});
  const [present, setPresent] = useState(() => new Set(presentIds));

  const toggle = (id: string) =>
    setPresent((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (players.length === 0) {
    return <p className="text-sm text-muted">Add players on the Players page first.</p>;
  }

  return (
    <form
      // Submitted by hand: a `<form action>` is reset by React after it runs, which would untick the boxes.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="space-y-3"
    >
      <input type="hidden" name="matchDayId" value={matchDayId} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{present.size} playing</span>
        <span className="text-muted">of {players.length}</span>
        <Button type="button" variant="ghost" onClick={() => setPresent(new Set(players.map((p) => p.id)))}>
          Select all
        </Button>
        <Button type="button" variant="ghost" onClick={() => setPresent(new Set())}>
          Clear
        </Button>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {players.map((player) => (
          <li key={player.id}>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm">
              <input
                type="checkbox"
                name="present"
                value={player.id}
                checked={present.has(player.id)}
                onChange={() => toggle(player.id)}
                className="size-5 accent-[var(--accent)]"
              />
              <span className="font-medium">{player.name}</span>
              <span className="text-muted">
                {player.role} · {player.rating}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
      {state.saved ? <p className="text-sm text-accent">Attendance saved.</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save attendance"}
      </Button>
    </form>
  );
}
