import Link from "next/link";
import { isAdmin } from "@/lib/admin-auth";
import { loadRecentMatches, statusLabel } from "@/lib/match";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export async function MatchHistory() {
  const [admin, matches] = await Promise.all([isAdmin(), loadRecentMatches()]);

  return (
    <div className="grid gap-5">
      {admin ? (
        <Link
          href="/matches/new"
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-transparent bg-[var(--btn-bg)] px-4 py-2 text-[0.95rem] font-semibold text-[var(--btn-fg)] sm:justify-self-start"
        >
          New match
        </Link>
      ) : null}

      {matches.length === 0 ? (
        <p className="text-sm text-muted">No matches yet.</p>
      ) : (
        <ul className="grid gap-3">
          {matches.map((match) => (
            <li key={match.id}>
              <Link href={`/m/${match.publicCode}`} className="frame block p-4 transition hover:border-accent">
                <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">
                  <span>{formatDate(match.createdAt)}</span>
                  <span className={match.status === "live" ? "badge" : ""}>{statusLabel[match.status]}</span>
                </div>
                <p className="font-serif text-2xl leading-tight">
                  {match.teamA.name} <span className="text-faint">vs</span> {match.teamB.name}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {match.overs} overs · {match.playersPerSide} a side · {match.ballType} ball
                  {match.resultText ? ` · ${match.resultText}` : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
