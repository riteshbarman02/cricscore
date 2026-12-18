"use client";

import { useActionState, useMemo, useState } from "react";
import { confirmTeams, type WeekFormState } from "@/app/this-week/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { shuffleTeams, type Shufflable } from "@/lib/shuffle";

type TeamBuilderProps = {
  matchDayId: string;
  attendees: Shufflable[];
  /** Every active player, so late arrivals can be added even if they were not ticked in attendance. */
  everyone: Shufflable[];
  history: [string, number][];
  initial: { nameA: string; nameB: string; teamA: string[]; teamB: string[]; captainA: string | null; captainB: string | null } | null;
};

type Side = "a" | "b";
/** Players on each side, plus the ones not placed yet (the pool, used when sorting by hand). */
type Teams = { a: Shufflable[]; b: Shufflable[]; pool: Shufflable[] };

const total = (players: Shufflable[]) => players.reduce((sum, p) => sum + p.rating, 0);
const countRole = (players: Shufflable[], role: string) => players.filter((p) => p.role === role).length;
const byName = (a: Shufflable, b: Shufflable) => a.name.localeCompare(b.name);

const small = "min-h-9 rounded-lg border border-white/20 px-2.5 text-xs font-semibold text-muted hover:text-foreground";

export function TeamBuilder({ matchDayId, attendees, everyone, history, initial }: TeamBuilderProps) {
  const [state, formAction, pending] = useActionState<WeekFormState, FormData>(confirmTeams, {});
  const historyMap = useMemo(() => new Map(history), [history]);

  const [nameA, setNameA] = useState(initial?.nameA ?? "Team A");
  const [nameB, setNameB] = useState(initial?.nameB ?? "Team B");
  // The captain of each side. Empty means "the highest-rated player", which is what the server picks.
  const [captains, setCaptains] = useState<{ a: string | null; b: string | null }>({ a: initial?.captainA ?? null, b: initial?.captainB ?? null });
  const [teams, setTeams] = useState<Teams>(() => {
    if (!initial) return { a: [], b: [], pool: [] };
    const byId = new Map(attendees.map((p) => [p.id, p]));
    const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((p): p is Shufflable => Boolean(p));
    const a = pick(initial.teamA);
    const b = pick(initial.teamB);
    const placed = new Set([...a, ...b].map((p) => p.id));
    return { a, b, pool: attendees.filter((p) => !placed.has(p.id)) };
  });

  const started = teams.a.length + teams.b.length + teams.pool.length > 0;

  const shuffle = () => {
    const result = shuffleTeams(attendees, { teammateHistory: historyMap, iterations: 600 });
    setTeams({ a: result.teamA, b: result.teamB, pool: [] });
  };

  /** Hand-sorting: everyone starts unplaced, and you put each player on a side. */
  const sortByHand = () => setTeams({ a: [], b: [], pool: [...attendees].sort(byName) });

  /** Fills the empty seats: shuffles only the players still in the pool, keeping the ones you placed. */
  const shufflePool = () => {
    if (teams.pool.length === 0) return;
    const result = shuffleTeams(teams.pool, { teammateHistory: historyMap, iterations: 600 });
    // The side with the lower rating total takes the stronger half, so the shuffle evens things out.
    const aFirst = total(teams.a) <= total(teams.b);
    const [first, second] = total(result.teamA) >= total(result.teamB) ? [result.teamA, result.teamB] : [result.teamB, result.teamA];
    setTeams((current) => ({
      a: [...current.a, ...(aFirst ? first : second)],
      b: [...current.b, ...(aFirst ? second : first)],
      pool: [],
    }));
  };

  const [extra, setExtra] = useState("");
  const [adding, setAdding] = useState(false);

  /** Adds a player who is not in any list yet (a late arrival) straight to a side, or to the unplaced list. */
  const addPlayer = (to: Side | "pool") => {
    const player = everyone.find((p) => p.id === extra);
    if (!player) return;
    setTeams((current) => ({ ...current, [to]: [...current[to], player] }));
    setExtra("");
  };

  const place = (player: Shufflable, from: Side | "pool", to: Side | "pool") => {
    if (from === to) return;
    setTeams((current) => ({
      ...current,
      [from]: current[from].filter((p) => p.id !== player.id),
      [to]: to === "pool" ? [...current.pool, player].sort(byName) : [...current[to], player],
    }));
  };

  const captainOf = (side: Side, players: Shufflable[]) => {
    const chosen = captains[side];
    if (chosen && players.some((p) => p.id === chosen)) return chosen;
    return [...players].sort((x, y) => y.rating - x.rating)[0]?.id ?? null;
  };
  const toggleCaptain = (side: Side, id: string) =>
    setCaptains((current) => ({ ...current, [side]: current[side] === id ? null : id }));

  if (attendees.length < 2) {
    return <p className="text-sm text-muted">Save attendance with at least two players to build teams.</p>;
  }

  const sides = [
    { key: "a" as const, name: nameA, setName: setNameA, players: teams.a, other: "b" as const },
    { key: "b" as const, name: nameB, setName: setNameB, players: teams.b, other: "a" as const },
  ];
  const unplaced = teams.pool.length;
  const inLists = new Set([...teams.a, ...teams.b, ...teams.pool].map((p) => p.id));
  const addable = everyone.filter((p) => !inLists.has(p.id)).sort(byName);
  const canConfirm = unplaced === 0 && teams.a.length > 0 && teams.b.length > 0;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="matchDayId" value={matchDayId} />
      <input type="hidden" name="teamA" value={JSON.stringify(teams.a.map((p) => p.id))} />
      <input type="hidden" name="teamB" value={JSON.stringify(teams.b.map((p) => p.id))} />
      <input type="hidden" name="captainA" value={captainOf("a", teams.a) ?? ""} />
      <input type="hidden" name="captainB" value={captainOf("b", teams.b) ?? ""} />

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={shuffle}>
          {started ? "Reshuffle" : "Shuffle teams"}
        </Button>
        <Button type="button" variant="ghost" onClick={sortByHand}>
          Sort by hand
        </Button>
        {unplaced > 0 && unplaced < attendees.length ? (
          <Button type="button" variant="ghost" onClick={shufflePool}>
            Shuffle the rest
          </Button>
        ) : null}
      </div>

      {started ? (
        <>
          {unplaced > 0 ? (
            <section className="frame min-w-0 p-4">
              <h3 className="mb-2 text-sm font-semibold">
                Not placed yet <span className="font-normal text-muted">({unplaced})</span>
              </h3>
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-1.5 sm:grid-cols-2">
                {teams.pool.map((player) => (
                  <li key={player.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate">
                      {player.name} <span className="text-muted">{player.role} · {player.rating}</span>
                    </span>
                    <span className="flex flex-none gap-1.5">
                      <button type="button" onClick={() => place(player, "pool", "a")} className={small} aria-label={`Put ${player.name} in ${nameA}`}>
                        → {nameA.slice(0, 8) || "A"}
                      </button>
                      <button type="button" onClick={() => place(player, "pool", "b")} className={small} aria-label={`Put ${player.name} in ${nameB}`}>
                        → {nameB.slice(0, 8) || "B"}
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {addable.length > 0 ? (
            <section className="frame min-w-0 p-4">
              <button type="button" onClick={() => setAdding((v) => !v)} aria-expanded={adding} className="text-sm font-semibold">
                {adding ? "Close" : "+ Add a player"}{" "}
                <span className="font-normal text-muted">({addable.length} not on a team)</span>
              </button>
              {adding ? (
                <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                  <select value={extra} onChange={(event) => setExtra(event.target.value)} aria-label="Player to add" className={inputClass}>
                    <option value="">Choose a player</option>
                    {addable.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.role} · {p.rating})
                      </option>
                    ))}
                  </select>
                  <Button type="button" variant="ghost" disabled={!extra} onClick={() => addPlayer("a")}>
                    Add to {nameA.slice(0, 12) || "A"}
                  </Button>
                  <Button type="button" variant="ghost" disabled={!extra} onClick={() => addPlayer("b")}>
                    Add to {nameB.slice(0, 12) || "B"}
                  </Button>
                </div>
              ) : null}
            </section>
          ) : null}

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
            {sides.map((side) => (
              <section key={side.key} className="frame min-w-0 p-4">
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
                {side.players.length === 0 ? <p className="text-sm text-faint">No players yet.</p> : null}
                <ul className="space-y-1.5">
                  {side.players.map((player) => (
                    <li key={player.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0 truncate">
                        {player.name} <span className="text-muted">{player.role} · {player.rating}</span>
                        {captainOf(side.key, side.players) === player.id ? <span className="badge ml-1.5">C</span> : null}
                      </span>
                      <span className="flex flex-none gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleCaptain(side.key, player.id)}
                          aria-pressed={captainOf(side.key, side.players) === player.id}
                          aria-label={`Make ${player.name} captain of ${side.name}`}
                          className={small}
                        >
                          Captain
                        </button>
                        <button
                          type="button"
                          onClick={() => place(player, side.key, side.other)}
                          className={small}
                          aria-label={`Move ${player.name} to the other team`}
                        >
                          {side.key === "a" ? "Move →" : "← Move"}
                        </button>
                        <button type="button" onClick={() => place(player, side.key, "pool")} className={small} aria-label={`Take ${player.name} out of the team`}>
                          Remove
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="text-sm text-muted">
            Rating gap: {Math.abs(total(teams.a) - total(teams.b))}. Tap &ldquo;Captain&rdquo; on a player to choose; if you don&rsquo;t, the highest-rated player on each side is captain.
          </p>
          {unplaced > 0 ? <p className="text-sm text-amber">Place the {unplaced} remaining {unplaced === 1 ? "player" : "players"} to confirm.</p> : null}
          {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
          {state.saved ? <p className="text-sm text-accent">Teams saved.</p> : null}
          <Button type="submit" disabled={pending || !canConfirm}>
            {pending ? "Saving..." : "Confirm teams"}
          </Button>
        </>
      ) : null}
    </form>
  );
}
