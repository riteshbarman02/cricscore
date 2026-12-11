import { Suspense } from "react";
import { LeaderboardTables } from "@/components/sections/leaderboards/leaderboard-tables";
import { PageHeading } from "@/components/ui/page-heading";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function LeaderboardsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeading kicker="Stats" title="Leaderboards" description="Built from every ball, across all finished matches." />
      <Suspense fallback={<p className="text-sm text-muted">Loading leaderboards...</p>}>
        <LeaderboardTables searchParams={searchParams} />
      </Suspense>
    </>
  );
}
