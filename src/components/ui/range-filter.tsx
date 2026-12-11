import Link from "next/link";
import { rangeOptions, type StatsRange } from "@/lib/stats-range";

/** One row of period choices. They are plain links, so the page is server-rendered for each period. */
export function RangeFilter({ path, current }: { path: string; current: StatsRange }) {
  return (
    <nav aria-label="Period" className="flex flex-wrap gap-2">
      {rangeOptions.map((option) => (
        <Link
          key={option.id}
          href={option.id === "all" ? path : `${path}?range=${option.id}`}
          aria-current={option.id === current ? "true" : undefined}
          className={`inline-flex min-h-11 items-center rounded-md border px-3 text-sm font-semibold transition ${
            option.id === current ? "border-accent/60 text-accent" : "border-border-strong text-muted hover:text-foreground"
          }`}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
