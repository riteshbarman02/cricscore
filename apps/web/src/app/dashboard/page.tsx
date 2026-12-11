"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Card, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import type { MatchView } from "@/lib/useMatch";

export default function Dashboard() {
  const { user, loading } = useRequireAuth();
  const [matches, setMatches] = useState<MatchView[]>([]);
  const [teams, setTeams] = useState<MatchView[]>([]);

  useEffect(() => {
    if (!user) return;
    api("/matches/mine").then(setMatches).catch(() => {});
    api("/teams").then(setTeams).catch(() => {});
  }, [user]);

  if (loading || !user) return <p className="text-slate-500">Loading…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Hi, {user.full_name}</h1>
        <div className="flex gap-2">
          <Link href="/matches/new">
            <Button>New match</Button>
          </Link>
          <Link href="/teams">
            <Button variant="outline">Manage teams</Button>
          </Link>
        </div>
      </div>

      <Card>
        <h2 className="mb-2 font-semibold">My player card</h2>
        {user.player ? (
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">{user.player.name}</div>
              <div className="text-xs text-slate-500">
                {[user.player.role, user.player.city].filter(Boolean).join(" · ")}
              </div>
            </div>
            <Link href={`/players/view?id=${user.player.id}`} className="text-sm text-green-700 hover:underline">
              View stats →
            </Link>
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            You have no player profile yet.{" "}
            <Link href="/profile" className="text-green-700 hover:underline">
              Create one
            </Link>
          </p>
        )}
      </Card>

      <section>
        <h2 className="mb-2 font-semibold">My matches</h2>
        {matches.length === 0 && <p className="text-sm text-slate-500">You have not created any matches.</p>}
        <div className="space-y-2">
          {matches.map((m) => (
            <Card key={m.public_id} className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate font-medium">{m.title}</div>
                <div className="text-xs text-slate-500">{m.result_text ?? m.match_date ?? ""}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusBadge status={m.status} />
                <Link href={`/live?m=${m.public_id}`}>
                  <Button variant="outline">View</Button>
                </Link>
                <Link href={`/matches/score?m=${m.public_id}`}>
                  <Button>Score</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">My teams</h2>
        {teams.length === 0 && <p className="text-sm text-slate-500">No teams yet.</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          {teams.map((t) => (
            <Card key={t.id}>
              <div className="font-medium">
                {t.name} <span className="text-xs text-slate-500">({t.short_name})</span>
              </div>
              <div className="text-xs text-slate-500">{t.players.length} players</div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
