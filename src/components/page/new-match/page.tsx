import { Suspense } from "react";
import { MatchWizard } from "@/components/sections/new-match/match-wizard";
import { PageHeading } from "@/components/ui/page-heading";

export function NewMatchPage() {
  return (
    <>
      <PageHeading
        kicker="Match setup"
        title="New match"
        description="Teams, rules and toss in under a minute, then share the QR codes."
      />
      <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
        <MatchWizard />
      </Suspense>
    </>
  );
}
