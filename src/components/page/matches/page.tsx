import { PageHeading } from "@/components/ui/page-heading";
import { MatchHistory } from "@/components/sections/matches/match-history";

export function MatchesPage() {
  return (
    <>
      <PageHeading title="Matches" description="History of every match day with teams, result and Player of the Match." />
      <MatchHistory />
    </>
  );
}
