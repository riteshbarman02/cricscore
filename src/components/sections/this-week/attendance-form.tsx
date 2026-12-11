"use client";

import { startTransition, useActionState, useMemo, useState } from "react";
import { saveAttendance, type WeekFormState } from "@/app/this-week/actions";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";

type AttendancePlayer = { id: string; name: string; role: string; rating: number };

type AttendanceFormProps = {
  matchDayId: string;
  players: AttendancePlayer[];
  presentIds: string[];
};

type SortKey = "name" | "name-desc" | "role" | "rating";
type Show = "all" | "in" | "out";

const sorters: Record<SortKey, (a: AttendancePlayer, b: AttendancePlayer) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  "name-desc": (a, b) => b.name.localeCompare(a.name),
  role: (a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name),
  rating: (a, b) => b.rating - a.rating || a.name.localeCompare(b.name),
};

const chip = (on: boolean) =>
  `min-h-9 rounded-full border px-3 text-xs font-semibold capitalize transition ${on ? "border-transparent bg-[var(--btn-bg)] text-[var(--btn-fg)]" : "border-white/20 text-muted hover:text-foreground"}`;

export function AttendanceForm({ matchDayId, players, presentIds }: AttendanceFormProps) {
  const [state, formAction, pending] = useActionState<WeekFormState, FormData>(saveAttendance, {});
  const [present, setPresent] = useState(() => new Set(presentIds));
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("name");
  const [show, setShow] = useState<Show>("all");
  const [role, setRole] = useState("all");

  const roles = useMemo(() => [...new Set(players.map((p) => p.role))].sort(), [players]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return players
      .filter((p) => !needle || p.name.toLowerCase().includes(needle))
      .filter((p) => role === "all" || p.role === role)
      .filter((p) => show === "all" || (show === "in") === present.has(p.id))
      .sort(sorters[sort]);
  }, [players, query, role, show, sort, present]);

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
      {/* The ticked players are sent from here, not from the boxes, so a filtered-out player is still saved. */}
      {[...present].map((id) => (
        <input key={id} type="hidden" name="present" value={id} />
      ))}

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search players"
          aria-label="Search players"
          className={inputClass}
        />
        <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)} aria-label="Sort players" className={`${inputClass} sm:w-48`}>
          <option value="name">Name A to Z</option>
          <option value="name-desc">Name Z to A</option>
          <option value="role">Role</option>
          <option value="rating">Rating, high to low</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {(["all", "in", "out"] as const).map((value) => (
          <button key={value} type="button" aria-pressed={show === value} onClick={() => setShow(value)} className={chip(show === value)}>
            {value === "all" ? "Everyone" : value === "in" ? "Playing" : "Not playing"}
          </button>
        ))}
        <span className="mx-1 w-px bg-white/15" aria-hidden />
        {["all", ...roles].map((value) => (
          <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)} className={chip(role === value)}>
            {value === "all" ? "All roles" : value}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{present.size} playing</span>
        <span className="text-muted">of {players.length}</span>
        <Button type="button" variant="ghost" onClick={() => setPresent((c) => new Set([...c, ...visible.map((p) => p.id)]))}>
          {visible.length === players.length ? "Select all" : "Select shown"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setPresent((c) => new Set([...c].filter((id) => !visible.some((p) => p.id === id))))}>
          {visible.length === players.length ? "Clear" : "Clear shown"}
        </Button>
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-muted">No players match. Clear the search or filters.</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((player) => (
            <li key={player.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm">
                <input type="checkbox" checked={present.has(player.id)} onChange={() => toggle(player.id)} className="size-5 accent-[var(--accent)]" />
                <span className="font-medium">{player.name}</span>
                <span className="text-muted">
                  {player.role} · {player.rating}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
      {state.saved ? <p className="text-sm text-accent">Attendance saved.</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save attendance"}
      </Button>
    </form>
  );
}
