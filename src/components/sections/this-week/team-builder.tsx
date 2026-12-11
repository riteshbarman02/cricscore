"use client";

import { useActionState, useMemo, useState } from "react";
import { confirmTeams, type WeekFormState } from "@/app/this-week/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { shuffleTeams, type Shufflable } from "@/lib/shuffle";

type TeamBuilderProps = {
  matchDayId: string;
  attendees: Shufflable[];
  history: [string, number][];
  initial: { nameA: string; nameB: string; teamA: string[]; teamB: string[] } | null;
};

const total = (players: Shufflable[]) => players.reduce((sum, p) => sum + p.rating, 0);
const countRole = (players: Shufflable[], role: string) => players.filter((p) => p.role === role).length;

export function TeamBuilder({ matchDayId, attendees, history, initial }: TeamBuilderProps) {
  const [state, formAction, pending] = useActionState<WeekFormState, FormData>(confirmTeams, {});
  const historyMap = useMemo(() => new Map(history), [history]);

  const [nameA, setNameA] = useState(initial?.nameA ?? "Team A");
  const [nameB, setNameB] = useState(initial?.nameB ?? "Team B");
  const [teams, setTeams] = useState<{ a: Shufflable[]; b: Shufflable[] }>(() => {
    if (!initial) return { a: [], b: [] };
    const byId = new Map(attendees.map((p) => [p.id, p]));
    const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((p): p is Shufflable => Boolean(p));
    return { a: pick(initial.teamA), b: pick(initial.teamB) };
  });

  const shuffled = teams.a.length + teams.b.length > 0;

  const shuffle = () => {
    const result = shuffleTeams(attendees, { teammateHistory: historyMap, iterations: 600 });
    setTeams({ a: result.teamA, b: result.teamB });
  };

  const move = (player: Shufflable, from: "a" | "b") => {
    const to = from === "a" ? "b" : "a";
    setTeams((current) => ({
      ...current,
      [from]: current[from].filter((p) => p.id !== player.id),
      [to]: [...current[to], player],
    }));
  };

  if (attendees.length < 2) {
    return <p className="text-sm text-muted">Save attendance with at least two players to build teams.</p>;
  }

  const sides = [
    { key: "a" as const, name: nameA, setName: setNameA, players: teams.a },
    { key: "b" as const, name: nameB, setName: setNameB, players: teams.b },
  ];

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="matchDayId" value={matchDayId} />
      <input type="hidden" name="teamA" value={JSON.stringify(teams.a.map((p) => p.id))} />
      <input type="hidden" name="teamB" value={JSON.stringify(teams.b.map((p) => p.id))} />

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={shuffle}>
          {shuffled ? "Reshuffle" : "Shuffle teams"}
        </Button>
      </div>

      {shuffled ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {sides.map((side) => (
              <section key={side.key} className="rounded-lg border border-border bg-card p-3">
                <Field label="Team name">
                  <input
                    name={side.key === "a" ? "nameA" : "nameB"}
                    value={side.name}
                    onChange={(event) => side.setName(event.target.value)}
                    maxLength={30}
                    className={inputClass}
                  />
                </Field>
                <p className="my-2 text-sm text-muted">
                  {side.players.length} players · rating {total(side.players)} · {countRole(side.players, "keeper")} keeper
                  · {countRole(side.players, "bowler") + countRole(side.players, "all-rounder")} bowling options
                </p>
                <ul className="space-y-1">
                  {side.players.map((player) => (
                    <li key={player.id} className="flex items-center justify-between gap-2 text-sm">
                      <span>
                        {player.name} <span className="text-muted">{player.role} · {player.rating}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => move(player, side.key)}
                        className="rounded border border-border px-2 py-0.5 text-xs text-muted hover:text-foreground"
                        aria-label={`Move ${player.name} to the other team`}
                      >
                        {side.key === "a" ? "Move →" : "← Move"}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="text-sm text-muted">
            Rating gap: {Math.abs(total(teams.a) - total(teams.b))}. The highest-rated player on each side becomes captain.
          </p>
          {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
          {state.saved ? <p className="text-sm text-accent">Teams confirmed.</p> : null}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Confirm teams"}
          </Button>
        </>
      ) : null}
    </form>
  );
}
