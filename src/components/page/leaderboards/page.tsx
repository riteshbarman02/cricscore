import { PageHeading } from "@/components/ui/page-heading";
import { LeaderboardTables } from "@/components/sections/leaderboards/leaderboard-tables";

export function LeaderboardsPage() {
  return (
    <>
      <PageHeading title="Leaderboards" description="Season and all-time stats built from the ball data." />
      <LeaderboardTables />
    </>
  );
}
