import { PageHeading } from "@/components/ui/page-heading";
import { ScoringPanel } from "@/components/sections/scorer/scoring-panel";

export function ScorerPage({ code }: { code: string }) {
  return (
    <>
      <PageHeading title="Scorer" description="PIN-protected panel for the person scoring this match." />
      <ScoringPanel code={code} />
    </>
  );
}
