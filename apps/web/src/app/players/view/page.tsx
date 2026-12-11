"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { api } from "@/lib/api";
import type { MatchView } from "@/lib/useMatch";

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md bg-slate-50 px-3 py-2 text-center">
      <div className="num text-lg font-bold">{value ?? "-"}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

function Profile() {
  const id = useSearchParams().get("id");
  const [p, setP] = useState<MatchView | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    api(`/players/${id}`)
      .then(setP)
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!p) return <p className="text-slate-500">Loading…</p>;
  const b = p.stats.batting;
  const w = p.stats.bowling;

  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-2xl font-bold">{p.name}</h1>
        <p className="text-sm text-slate-500">
          {[p.role?.replace("_", " "), p.batting_style, p.bowling_style, p.city].filter(Boolean).join(" · ")}
        </p>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Batting</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          <Stat label="Innings" value={b.innings} />
          <Stat label="Runs" value={b.runs} />
          <Stat label="Highest" value={b.highest} />
          <Stat label="Average" value={b.average} />
          <Stat label="Strike rate" value={b.strike_rate} />
          <Stat label="50s / 100s" value={`${b.fifties} / ${b.hundreds}`} />
          <Stat label="4s" value={b.fours} />
          <Stat label="6s" value={b.sixes} />
          <Stat label="Not outs" value={b.not_outs} />
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Bowling</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          <Stat label="Innings" value={w.innings} />
          <Stat label="Overs" value={w.overs} />
          <Stat label="Wickets" value={w.wickets} />
          <Stat label="Best" value={w.best} />
          <Stat label="Average" value={w.average} />
          <Stat label="Economy" value={w.economy} />
        </div>
      </Card>
      <section>
        <h2 className="mb-2 font-semibold">Recent matches</h2>
        {p.recent_matches.length === 0 && <p className="text-sm text-slate-500">No matches yet.</p>}
        <div className="space-y-2">
          {p.recent_matches.map((m: MatchView) => (
            <Link key={m.public_id} href={`/live?m=${m.public_id}`}>
              <Card className="mb-2 hover:shadow-md">
                <div className="font-medium">{m.title}</div>
                <div className="text-xs text-slate-500">
                  {m.team} · {m.result_text ?? m.status}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function PlayerViewPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Profile />
    </Suspense>
  );
}
