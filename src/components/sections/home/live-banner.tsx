import Link from "next/link";
import { loadRecentMatches, statusLabel, type MatchSummary } from "@/lib/match";

function MatchCard({ match, label }: { match: MatchSummary; label: string }) {
  const live = match.status === "live" || match.status === "innings_break";
  return (
    <Link href={`/m/${match.publicCode}`} className="frame block p-5 transition hover:border-accent">
      <span className="kicker">{label}</span>
      <p className="mt-3 font-serif text-3xl leading-tight">
        {match.teamA.name} <span className="text-faint">vs</span> {match.teamB.name}
      </p>
      <p className="mt-2 text-sm text-muted">
        {match.resultText ?? `${statusLabel[match.status]} · ${match.overs} overs`}
      </p>
      <p className={`mt-3 font-mono text-xs uppercase tracking-[0.14em] ${live ? "text-accent" : "text-faint"}`}>
        {live ? "Watch live →" : "View scorecard →"}
      </p>
    </Link>
  );
}

export async function LiveBanner() {
  const matches = await loadRecentMatches(12);
  const live = matches.filter((m) => m.status === "live" || m.status === "innings_break");
  const lastResult = matches.find((m) => m.status === "completed");

  if (live.length === 0 && !lastResult) {
    return (
      <section className="frame p-5">
        <span className="kicker">No match yet</span>
        <p className="mt-3 text-muted">
          When a match is created it shows up here, and everyone can follow it live from the QR code.{" "}
          <Link href="/matches" className="text-accent underline">
            See all matches
          </Link>
        </p>
      </section>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {live.map((match) => (
        <MatchCard key={match.id} match={match} label="Live now" />
      ))}
      {lastResult ? <MatchCard match={lastResult} label="Last result" /> : null}
    </div>
  );
}
