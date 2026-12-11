import { Suspense } from "react";
import { TeamShuffle } from "@/components/sections/this-week/team-shuffle";
import { PageHeading } from "@/components/ui/page-heading";

export function ThisWeekPage() {
  return (
    <>
      <PageHeading
        title="This week"
        description="Mark attendance, shuffle into balanced teams and create the match."
      />
      <Suspense fallback={<p className="text-sm text-muted">Loading this week...</p>}>
        <TeamShuffle />
      </Suspense>
    </>
  );
}
