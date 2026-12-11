import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import { ChevronRightIcon } from "@/components/ui/icons";
import { PerformerCard } from "@/components/ui/performer-card";
import { ScoreboardCard } from "@/components/ui/scoreboard-card";
import { SnapCarousel } from "@/components/ui/snap-carousel";
import { TeamLogo } from "@/components/ui/team-logo";
import { loadHome } from "@/lib/home";
import type { ResultCard } from "@/lib/result-card";

const footerLinks = (code: string) => [
  { label: "Scorecard", href: `/m/${code}?tab=scorecard` },
  { label: "Graphs", href: `/m/${code}?tab=graphs` },
];

function SectionHead({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
      <Link href={href} className="inline-flex min-h-9 items-center gap-0.5 text-sm font-medium text-muted hover:text-foreground">
        View all
        <ChevronRightIcon width={16} height={16} />
      </Link>
    </div>
  );
}

function ResultRow({ card }: { card: ResultCard }) {
  return (
    <Link href={`/m/${card.code}`} className="frame flex items-center gap-3 p-3.5 transition active:scale-[0.99]">
      <div className="flex flex-none -space-x-2">
        <TeamLogo side="A" name={card.teams[0].name} src={card.teams[0].logoUrl} color={card.teams[0].color} size={40} className="ring-2 ring-[#0b2316]" />
        <TeamLogo side="B" name={card.teams[1].name} src={card.teams[1].logoUrl} color={card.teams[1].color} size={40} className="ring-2 ring-[#0b2316]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">
          {card.teams[0].name} <span className="font-medium text-faint">vs</span> {card.teams[1].name}
        </p>
        <p className="truncate text-sm text-muted">{card.headline}</p>
      </div>
      <ChevronRightIcon className="flex-none text-faint" width={18} height={18} />
    </Link>
  );
}

function EmptyState() {
  return (
    <section className="frame grid justify-items-center gap-3 p-8 text-center">
      <BrandMark size={72} />
      <h2 className="text-2xl font-extrabold">No matches yet</h2>
      <p className="max-w-[34ch] text-sm text-muted">When a match is created it shows up here, and everyone can follow it live from the QR code.</p>
      <Link href="/matches" className="mt-1 inline-flex min-h-11 items-center rounded-2xl bg-[var(--btn-bg)] px-5 font-semibold text-[var(--btn-fg)]">
        See all matches
      </Link>
    </section>
  );
}

export async function LiveBanner() {
  const { cards, performers } = await loadHome(8);

  if (cards.length === 0) return <EmptyState />;

  const featured = cards.slice(0, 5);
  const recent = cards.filter((card) => card.status === "result").slice(0, 4);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <SnapCarousel label="Matches" itemClass="w-[74%] max-w-[20rem] sm:w-[19.5rem]">
        {featured.map((card) => (
          <ScoreboardCard key={card.code} card={card} href={`/m/${card.code}`} footer={footerLinks(card.code)} compact />
        ))}
      </SnapCarousel>

      {performers.length > 0 ? (
        <section className="min-w-0">
          <SectionHead title="Top performers" href="/leaderboards" />
          <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {performers.map((p) => (
              <PerformerCard key={p.title} href={`/players/${p.playerId}`} name={p.name} photoUrl={p.photoUrl} title={p.title} badge={p.badge} value={p.value} unit={p.unit} />
            ))}
          </div>
        </section>
      ) : null}

      {recent.length > 0 ? (
        <section>
          <SectionHead title="Recent results" href="/matches" />
          <div className="grid gap-2.5 md:grid-cols-2">
            {recent.map((card) => (
              <ResultRow key={card.code} card={card} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
