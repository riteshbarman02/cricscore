"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, ErrorText, Input, Label } from "@/components/ui";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import type { MatchView } from "@/lib/useMatch";

function SquadEditor({ team, onChange }: { team: MatchView; onChange: () => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<MatchView[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => api(`/players?q=${encodeURIComponent(q)}&limit=8`).then(setResults).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [q]);

  const inSquad = new Set(team.players.map((p: MatchView) => p.id));

  async function add(playerId: number) {
    setError("");
    try {
      await api(`/teams/${team.id}/players`, { body: { player_id: playerId } });
      setQ("");
      onChange();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function createAndAdd() {
    setError("");
    try {
      const p = await api("/players", { body: { name: q.trim() } });
      await add(p.id);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function remove(playerId: number) {
    await api(`/teams/${team.id}/players/${playerId}`, { method: "DELETE" });
    onChange();
  }

  return (
    <Card>
      <h3 className="font-semibold">
        {team.name} <span className="text-xs font-normal text-slate-500">({team.short_name})</span>
      </h3>
      <ul className="my-2 divide-y divide-slate-100 text-sm">
        {team.players.map((p: MatchView) => (
          <li key={p.id} className="flex items-center justify-between py-1">
            <span>{p.name}</span>
            <button className="text-xs text-red-600 hover:underline" onClick={() => remove(p.id)}>
              remove
            </button>
          </li>
        ))}
        {team.players.length === 0 && <li className="py-1 text-slate-500">No players yet.</li>}
      </ul>
      <Label>Add player (search or create)</Label>
      <Input placeholder="Player name" value={q} onChange={(e) => setQ(e.target.value)} />
      {q.trim() && (
        <div className="mt-2 space-y-1">
          {results
            .filter((p) => !inSquad.has(p.id))
            .map((p) => (
              <button
                key={p.id}
                onClick={() => add(p.id)}
                className="block w-full rounded border border-slate-200 px-2 py-1 text-left text-sm hover:bg-green-50"
              >
                + {p.name} {p.city && <span className="text-xs text-slate-500">· {p.city}</span>}
              </button>
            ))}
          <Button variant="outline" onClick={createAndAdd}>
            Create “{q.trim()}” and add
          </Button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}

export default function TeamsPage() {
  const { user, loading } = useRequireAuth();
  const [teams, setTeams] = useState<MatchView[]>([]);
  const [name, setName] = useState("");
  const [short, setShort] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => api("/teams").then(setTeams).catch(() => {}), []);
  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (loading || !user) return <p className="text-slate-500">Loading…</p>;

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/teams", { body: { name, short_name: short } });
      setName("");
      setShort("");
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My teams</h1>
      <Card>
        <form onSubmit={create} className="grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
          <div>
            <Label>Team name</Label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label>Short name</Label>
            <Input required maxLength={8} value={short} onChange={(e) => setShort(e.target.value)} />
          </div>
          <Button type="submit">Create team</Button>
        </form>
        <ErrorText>{error}</ErrorText>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {teams.map((t) => (
          <SquadEditor key={t.id} team={t} onChange={load} />
        ))}
      </div>
    </div>
  );
}
