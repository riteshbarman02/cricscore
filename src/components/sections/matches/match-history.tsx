import Link from "next/link";
import { ScoreboardCard } from "@/components/ui/scoreboard-card";
import { isAdmin } from "@/lib/admin-auth";
import { loadCards } from "@/lib/home";

const footerLinks = (code: string) => [
  { label: "Scorecard", href: `/m/${code}?tab=scorecard` },
  { label: "Graphs", href: `/m/${code}?tab=graphs` },
];

export async function MatchHistory() {
  const [admin, cards] = await Promise.all([isAdmin(), loadCards(12)]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {admin ? (
        <Link
          href="/matches/new"
          className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-[var(--btn-bg)] px-5 text-[0.95rem] font-semibold text-[var(--btn-fg)] shadow-[0_10px_30px_-12px_var(--accent)] sm:justify-self-start"
        >
          New match
        </Link>
      ) : null}

      {cards.length === 0 ? (
        <p className="text-sm text-muted">No matches yet.</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {cards.map((card) => (
            <ScoreboardCard key={card.code} card={card} href={`/m/${card.code}`} footer={footerLinks(card.code)} />
          ))}
        </div>
      )}
    </div>
  );
}
