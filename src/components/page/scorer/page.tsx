import { Suspense } from "react";
import { ScorerGate } from "@/components/sections/scorer/scorer-gate";
import { PageHeading } from "@/components/ui/page-heading";

export function ScorerPage({ code }: { code: string }) {
  return (
    <>
      <PageHeading kicker="Scorer" title="Scoring" description="Ball by ball. Only one device can score at a time." />
      <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
        <ScorerGate code={code} />
      </Suspense>
    </>
  );
}
