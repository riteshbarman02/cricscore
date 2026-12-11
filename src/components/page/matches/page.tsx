import { Suspense } from "react";
import { MatchHistory } from "@/components/sections/matches/match-history";
import { PageHeading } from "@/components/ui/page-heading";

export function MatchesPage() {
  return (
    <>
      <PageHeading
        kicker="History"
        title="Matches"
        description="Every match with teams, status and result. Tap one for the live page."
      />
      <Suspense fallback={<p className="text-sm text-muted">Loading matches...</p>}>
        <MatchHistory />
      </Suspense>
    </>
  );
}
