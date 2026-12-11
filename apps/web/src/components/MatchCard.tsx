import Link from "next/link";
import type { MatchView } from "@/lib/useMatch";
import { Card, StatusBadge } from "./ui";

export default function MatchCard({ m }: { m: MatchView }) {
  return (
    <Link href={`/live?m=${m.public_id}`}>
      <Card className="transition-shadow hover:shadow-md">
        <div className="mb-1 flex items-center justify-between">
          <span className="truncate text-sm font-semibold">{m.title}</span>
          <StatusBadge status={m.status} />
        </div>
        <div className="space-y-0.5 text-sm">
          {m.scores?.length ? (
            m.scores.map((s: MatchView, i: number) => (
              <div key={i} className="flex justify-between">
                <span>{s.team}</span>
                <span className="num font-semibold">
                  {s.runs}/{s.wickets} <span className="font-normal text-slate-500">({s.overs})</span>
                </span>
              </div>
            ))
          ) : (
            <div>
              {m.team_a.name} vs {m.team_b.name}
            </div>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-600">{m.summary}</p>
        {m.venue && <p className="text-xs text-slate-400">{m.venue}</p>}
      </Card>
    </Link>
  );
}
