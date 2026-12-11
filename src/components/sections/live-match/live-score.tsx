import Link from "next/link";
import { InfoCard } from "@/components/ui/info-card";
import { isMatchCode } from "@/lib/match-code";
import { loadMatchByCode, statusLabel } from "@/lib/match";

export async function LiveScore({ code }: { code: string }) {
  const match = isMatchCode(code) ? await loadMatchByCode(code) : null;

  if (!match) {
    return (
      <InfoCard title="Match not found">
        This link doesn&apos;t match any game. Check the QR code or ask the organiser for the link.{" "}
        <Link href="/matches" className="text-accent underline">
          See all matches
        </Link>
      </InfoCard>
    );
  }

  const tossWinner = match.tossWinnerId === match.teamA.id ? match.teamA : match.teamB;

  const rules = [
    `${match.overs} overs`,
    `${match.playersPerSide} a side`,
    `${match.ballType} ball`,
    `wide ${match.widePenalty}`,
    `no-ball ${match.noBallPenalty}`,
    match.freeHit ? "free hit" : "no free hit",
    match.lastManStands ? "last man stands" : null,
    match.maxOversPerBowler ? `max ${match.maxOversPerBowler} overs a bowler` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="grid gap-5">
      <section className="frame grid gap-4 p-5 text-center">
        <span className="kicker justify-self-center">{statusLabel[match.status]}</span>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div>
            <div className="mx-auto mb-2 h-1 w-10 rounded-full" style={{ background: match.teamA.color }} />
            <p className="font-serif text-2xl leading-tight">{match.teamA.name}</p>
          </div>
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-faint">vs</span>
          <div>
            <div className="mx-auto mb-2 h-1 w-10 rounded-full" style={{ background: match.teamB.color }} />
            <p className="font-serif text-2xl leading-tight">{match.teamB.name}</p>
          </div>
        </div>
        {match.tossDecision ? (
          <p className="text-sm text-muted">
            {tossWinner.name} won the toss and chose to {match.tossDecision} first.
          </p>
        ) : null}
        {match.resultText ? <p className="font-serif text-2xl text-accent">{match.resultText}</p> : null}
        {match.status === "scheduled" ? (
          <p className="text-sm text-faint">Waiting for the scorer to start. This page will show the live score.</p>
        ) : null}
      </section>

      <InfoCard title="Rules">
        <ul className="flex flex-wrap gap-2">
          {rules.map((rule) => (
            <li key={rule} className="chip">
              {rule}
            </li>
          ))}
        </ul>
        {match.notes ? <p className="mt-3">House rules: {match.notes}</p> : null}
      </InfoCard>
    </div>
  );
}
