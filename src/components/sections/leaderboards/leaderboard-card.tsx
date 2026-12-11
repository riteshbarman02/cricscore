import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import type { BoardRow } from "@/lib/leaderboards";

type LeaderboardCardProps = {
  title: string;
  /** A small tag such as "Orange cap". It is a label only. */
  badge?: { text: string; tone: "amber" | "red" };
  rows: BoardRow[];
  names: Record<string, string>;
  photos: Record<string, string | null>;
  note?: string;
};

export function LeaderboardCard({ title, badge, rows, names, photos, note }: LeaderboardCardProps) {
  return (
    <section className="frame grid content-start gap-3 p-4">
      <header className="flex items-start justify-between gap-3">
        <h2 className="text-xl font-extrabold leading-tight tracking-tight">{title}</h2>
        {badge ? <span className={`badge flex-none ${badge.tone === "amber" ? "!bg-amber/20 !text-amber" : "!bg-danger/20 !text-danger"}`}>{badge.text}</span> : null}
      </header>

      {rows.length === 0 ? (
        <p className="text-sm text-muted">Nobody yet.</p>
      ) : (
        <ol className="grid">
          {rows.map((row, index) => (
            <li key={row.playerId} className="flex items-center gap-3 border-t border-dashed border-border py-2 first:border-t-0">
              <span className={`w-5 flex-none text-center font-mono text-sm ${index === 0 ? "font-semibold text-accent" : "text-faint"}`}>{index + 1}</span>
              <Link href={`/players/${row.playerId}`} className="flex min-w-0 flex-1 items-center gap-3 hover:text-accent">
                <Avatar src={photos[row.playerId]} name={names[row.playerId] ?? ""} size={40} />
                <span className="grid min-w-0">
                  <span className="truncate font-semibold">{names[row.playerId] ?? "Unknown"}</span>
                  <span className="truncate text-xs text-muted">{row.detail}</span>
                </span>
              </Link>
              <strong className="flex-none font-mono text-xl font-semibold">{row.label}</strong>
            </li>
          ))}
        </ol>
      )}

      {note ? <p className="font-mono text-[0.65rem] uppercase tracking-[0.1em] text-faint">{note}</p> : null}
    </section>
  );
}
