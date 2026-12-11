"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, Input } from "@/components/ui";
import { api } from "@/lib/api";
import type { MatchView } from "@/lib/useMatch";

export default function PlayersPage() {
  const [q, setQ] = useState("");
  const [players, setPlayers] = useState<MatchView[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/players?q=${encodeURIComponent(q)}`).then(setPlayers).catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Players</h1>
      <Input placeholder="Search by name or city" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid gap-2 sm:grid-cols-2">
        {players.map((p) => (
          <Link key={p.id} href={`/players/view?id=${p.id}`}>
            <Card className="hover:shadow-md">
              <div className="font-medium">{p.name}</div>
              <div className="text-xs text-slate-500">
                {[p.role?.replace("_", " "), p.city].filter(Boolean).join(" · ") || "—"}
              </div>
            </Card>
          </Link>
        ))}
        {players.length === 0 && <p className="text-sm text-slate-500">No players found.</p>}
      </div>
    </div>
  );
}
