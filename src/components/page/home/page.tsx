import { Suspense } from "react";
import { LiveBanner } from "@/components/sections/home/live-banner";
import { PageHeading } from "@/components/ui/page-heading";

export function HomePage() {
  return (
    <>
      <PageHeading
        kicker="Turf cricket"
        title="Turf Cricket Scorer"
        description="Weekly turf matches: live scores, balanced teams and season stats."
      />
      <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
        <LiveBanner />
      </Suspense>
    </>
  );
}
