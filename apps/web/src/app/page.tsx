"use client";

import { useEffect, useState } from "react";
import MatchCard from "@/components/MatchCard";
import { api } from "@/lib/api";
import type { MatchView } from "@/lib/useMatch";

export default function Home() {
  const [matches, setMatches] = useState<MatchView[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = () =>
      api<MatchView[]>("/matches")
        .then(setMatches)
        .catch((e) => setError(e.message));
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, []);

  const live = matches?.filter((m) => m.status === "live" || m.status === "innings_break") ?? [];
  const rest = matches?.filter((m) => !live.includes(m)) ?? [];

  return (
    <div className="space-y-8">
      <section className="rounded-xl bg-green-700 px-6 py-8 text-white">
        <h1 className="text-3xl font-bold">Score every ball. Share every match.</h1>
        <p className="mt-2 max-w-xl text-green-50">
          Create a match, score ball by ball and let anyone follow the live scorecard by scanning a QR code.
        </p>
      </section>
      {error && <p className="text-sm text-red-600">Could not load matches: {error}</p>}
      {matches === null && !error && <p className="text-sm text-slate-500">Loading…</p>}
      {live.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Live now</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {live.map((m) => (
              <MatchCard key={m.public_id} m={m} />
            ))}
          </div>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-lg font-semibold">Recent matches</h2>
        {matches && rest.length === 0 && <p className="text-sm text-slate-500">No matches yet.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {rest.map((m) => (
            <MatchCard key={m.public_id} m={m} />
          ))}
        </div>
      </section>
    </div>
  );
}
