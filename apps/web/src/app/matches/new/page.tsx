"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, ErrorText, Input, Label, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import type { MatchView } from "@/lib/useMatch";

function XiPicker({
  team,
  selected,
  max,
  onChange,
}: {
  team: MatchView | undefined;
  selected: number[];
  max: number;
  onChange: (ids: number[]) => void;
}) {
  if (!team) return null;
  return (
    <Card>
      <div className="mb-2 flex justify-between text-sm font-semibold">
        <span>{team.name} — playing XI</span>
        <span className="num text-slate-500">
          {selected.length}/{max}
        </span>
      </div>
      {team.players.length === 0 && <p className="text-sm text-slate-500">This squad has no players.</p>}
      <div className="space-y-1">
        {team.players.map((p: MatchView) => {
          const on = selected.includes(p.id);
          return (
            <label key={p.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={on}
                disabled={!on && selected.length >= max}
                onChange={() => onChange(on ? selected.filter((i) => i !== p.id) : [...selected, p.id])}
              />
              {p.name}
            </label>
          );
        })}
      </div>
    </Card>
  );
}

export default function NewMatchPage() {
  const { user, loading } = useRequireAuth();
  const router = useRouter();
  const [myTeams, setMyTeams] = useState<MatchView[]>([]);
  const [allTeams, setAllTeams] = useState<MatchView[]>([]);
  const [f, setF] = useState({
    title: "",
    venue: "",
    match_date: "",
    overs: 20,
    players_per_side: 11,
    a: "",
    b: "",
  });
  const [xiA, setXiA] = useState<number[]>([]);
  const [xiB, setXiB] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    api("/teams").then(setMyTeams).catch(() => {});
    api("/teams?all=true").then(setAllTeams).catch(() => {});
  }, [user]);

  if (loading || !user) return <p className="text-slate-500">Loading…</p>;

  const teamA = myTeams.find((t) => String(t.id) === f.a);
  const teamB = allTeams.find((t) => String(t.id) === f.b);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const m = await api("/matches", {
        body: {
          title: f.title,
          venue: f.venue || null,
          match_date: f.match_date || null,
          overs_per_innings: Number(f.overs),
          players_per_side: Number(f.players_per_side),
          team_a_id: Number(f.a),
          team_b_id: Number(f.b),
          team_a_players: xiA,
          team_b_players: xiB,
        },
      });
      router.push(`/matches/score?m=${m.public_id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="text-2xl font-bold">Create match</h1>
      {myTeams.length === 0 && (
        <p className="text-sm text-slate-600">
          You need a team first.{" "}
          <Link href="/teams" className="text-green-700 hover:underline">
            Create one
          </Link>
        </p>
      )}
      <Card className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label>Title</Label>
          <Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </div>
        <div>
          <Label>Venue</Label>
          <Input value={f.venue} onChange={(e) => setF({ ...f, venue: e.target.value })} />
        </div>
        <div>
          <Label>Date</Label>
          <Input type="date" value={f.match_date} onChange={(e) => setF({ ...f, match_date: e.target.value })} />
        </div>
        <div>
          <Label>Overs per innings</Label>
          <Input
            type="number"
            min={1}
            max={50}
            value={f.overs}
            onChange={(e) => setF({ ...f, overs: Number(e.target.value) })}
          />
        </div>
        <div>
          <Label>Players per side</Label>
          <Input
            type="number"
            min={2}
            max={11}
            value={f.players_per_side}
            onChange={(e) => setF({ ...f, players_per_side: Number(e.target.value) })}
          />
        </div>
        <div>
          <Label>Team A (yours)</Label>
          <Select
            required
            value={f.a}
            onChange={(e) => {
              setF({ ...f, a: e.target.value });
              setXiA([]);
            }}
          >
            <option value="">Select…</option>
            {myTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Team B (any team)</Label>
          <Select
            required
            value={f.b}
            onChange={(e) => {
              setF({ ...f, b: e.target.value });
              setXiB([]);
            }}
          >
            <option value="">Select…</option>
            {allTeams
              .filter((t) => String(t.id) !== f.a)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </Select>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <XiPicker team={teamA} selected={xiA} max={f.players_per_side} onChange={setXiA} />
        <XiPicker team={teamB} selected={xiB} max={f.players_per_side} onChange={setXiB} />
      </div>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy || xiA.length < 2 || xiB.length < 2}>
        {busy ? "Creating…" : "Create match"}
      </Button>
    </form>
  );
}
