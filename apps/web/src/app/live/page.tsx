"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { OverChips, Scorecard } from "@/components/Scorecard";
import { Badge, Card, StatusBadge } from "@/components/ui";
import { useMatch } from "@/lib/useMatch";

function Live() {
  const id = useSearchParams().get("m");
  const { match, error, connected } = useMatch(id);

  if (!id) return <p>No match id in the link.</p>;
  if (error && !match) return <p className="text-red-600">Could not load match: {error}</p>;
  if (!match) return <p className="text-slate-500">Loading…</p>;

  const cur = match.innings[match.innings.length - 1];
  const inProgress = match.status === "live" && cur;

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold">{match.title}</h1>
            <p className="text-xs text-slate-500">
              {[match.venue, match.match_date, `${match.overs} overs`].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <StatusBadge status={match.status} />
            <Badge tone={connected ? "green" : "slate"}>{connected ? "Real-time" : "Polling"}</Badge>
          </div>
        </div>

        <div className="mt-4 space-y-1">
          {match.innings.length === 0 && (
            <p className="text-sm">
              {match.team_a.name} vs {match.team_b.name}
            </p>
          )}
          {match.innings.map((i: any) => (
            <div key={i.number} className="flex items-baseline justify-between">
              <span className="font-medium">{i.batting_team}</span>
              <span className="num text-2xl font-bold">
                {i.runs}/{i.wickets}
                <span className="ml-1 text-sm font-normal text-slate-500">({i.overs})</span>
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm font-semibold text-green-800">{match.summary}</p>
        {match.toss && <p className="text-xs text-slate-500">{match.toss}</p>}
      </Card>

      {inProgress && (
        <Card className="space-y-3">
          <div className="grid gap-1 text-sm sm:grid-cols-2">
            <div>
              <div>
                🏏 <b>{cur.striker ?? "—"}*</b>
              </div>
              <div className="text-slate-600">{cur.non_striker ?? "—"}</div>
            </div>
            <div className="sm:text-right">
              ⚾ <b>{cur.bowler ?? "—"}</b>
              <div className="text-xs text-slate-500">CRR {cur.run_rate.toFixed(2)}</div>
            </div>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500">THIS OVER</p>
            <OverChips balls={cur.this_over} />
          </div>
        </Card>
      )}

      <Scorecard match={match} />
    </div>
  );
}

export default function LivePage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Live />
    </Suspense>
  );
}
