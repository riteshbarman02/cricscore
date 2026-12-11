import Link from "next/link";
import type { ReactNode } from "react";
import { TeamLogo } from "@/components/ui/team-logo";
import type { CardTeam, ResultCard } from "@/lib/result-card";

const pill: Record<ResultCard["status"], string> = {
  live: "bg-[#e5484d] text-white",
  result: "bg-amber/90 text-[#2a1a00]",
  break: "bg-white/20 text-foreground",
  upcoming: "bg-white/12 text-muted ring-1 ring-white/20",
  abandoned: "bg-white/12 text-faint ring-1 ring-white/15",
};

function StatusPill({ card, compact }: { card: ResultCard; compact: boolean }) {
  return (
    <span className={`inline-flex flex-none items-center gap-1.5 rounded-full font-sans font-semibold uppercase tracking-wide ${compact ? "px-2.5 py-0.5 text-[0.65rem]" : "px-3 py-1 text-xs"} ${pill[card.status]}`}>
      {card.status === "live" ? <span className="size-1.5 animate-pulse rounded-full bg-white" /> : null}
      {card.statusLabel}
    </span>
  );
}

function TeamRow({ team, side, compact }: { team: CardTeam; side: "A" | "B"; compact: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <TeamLogo side={side} name={team.name} src={team.logoUrl} color={team.color} size={compact ? 34 : 44} />
        <span className={`truncate font-bold uppercase tracking-wide ${compact ? "text-[0.95rem]" : "text-lg"}`}>{team.name}</span>
      </div>
      {team.score ? (
        <span className={`flex-none whitespace-nowrap font-bold leading-none tabular-nums ${compact ? "text-xl" : "text-2xl"}`}>
          {team.score}
          <span className={`ml-1.5 font-medium text-muted ${compact ? "text-xs" : "text-sm"}`}>({team.overs})</span>
        </span>
      ) : (
        <span className="flex-none text-xl font-semibold text-faint">-</span>
      )}
    </div>
  );
}

type ScoreboardCardProps = {
  card: ResultCard;
  /** Extra content inside the dark part, under the result line (the live page puts run rates here). */
  children?: ReactNode;
  /** Two links for the strip under the card, like "Schedule / Points table" in the reference. */
  footer?: { label: string; href: string }[];
  /** Makes the whole top part a link to the match page. */
  href?: string;
  /** A smaller card for the home carousel: tighter padding, smaller logos and type. */
  compact?: boolean;
};

/**
 * The scoreboard card from the reference design, in iOS glass: a label and status pill, a row per team
 * (picture, name, score and overs), the result line, and a lighter strip of links underneath.
 */
export function ScoreboardCard({ card, children, footer, href, compact = false }: ScoreboardCardProps) {
  const top = (
    <div className={`grid ${compact ? "gap-3 p-4" : "gap-4 p-5"}`}>
      <div className="flex items-center justify-between gap-3">
        <span className={`truncate font-medium uppercase tracking-wide text-muted ${compact ? "text-xs" : "text-sm"}`}>{card.label}</span>
        <StatusPill card={card} compact={compact} />
      </div>
      <div className={`grid ${compact ? "gap-2.5" : "gap-3.5"}`}>
        <TeamRow team={card.teams[0]} side="A" compact={compact} />
        <TeamRow team={card.teams[1]} side="B" compact={compact} />
      </div>
      <p className={`text-balance font-semibold uppercase leading-snug tracking-wide text-foreground/90 ${compact ? "text-[0.78rem]" : "text-[0.95rem]"}`}>{card.headline}</p>
      {card.potm ? (
        <p className="text-xs uppercase tracking-wide text-amber">
          Player of the match <span className="font-bold text-foreground">{card.potm}</span>
        </p>
      ) : null}
      {children}
    </div>
  );

  return (
    // grid-rows-[1fr_auto]: when cards sit side by side the top part stretches, so every card is the same height
    <article className="grid h-full w-full grid-rows-[1fr_auto]">
      <div className={`glass-dark relative z-10 ${footer ? "rounded-b-[28px]" : ""}`}>
        {href ? (
          <Link href={href} className="block h-full rounded-[28px] transition active:scale-[0.99]">
            {top}
          </Link>
        ) : (
          top
        )}
      </div>
      {footer ? (
        <div className={`glass-foot -mt-5 flex items-center justify-between font-semibold uppercase tracking-wide text-muted ${compact ? "px-4 pb-2 pt-7 text-[0.68rem]" : "px-5 pb-3 pt-8 text-xs"}`}>
          {footer.map((item) => (
            <Link key={item.label} href={item.href} className="inline-flex min-h-9 items-center hover:text-foreground">
              {item.label}
            </Link>
          ))}
        </div>
      ) : null}
    </article>
  );
}
