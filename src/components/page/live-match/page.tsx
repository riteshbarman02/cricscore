import { Suspense } from "react";
import { AdminPanel } from "@/components/sections/live-match/admin-panel";
import { LiveScore } from "@/components/sections/live-match/live-score";
import { PageHeading } from "@/components/ui/page-heading";

export function LiveMatchPage({ code }: { code: string }) {
  return (
    <>
      <PageHeading kicker="Match centre" title="Match" description="Follow the match from your phone." />
      <Suspense fallback={<p className="text-sm text-muted">Loading match...</p>}>
        <LiveScore code={code} />
      </Suspense>
      <div className="mt-8">
        <Suspense fallback={null}>
          <AdminPanel code={code} />
        </Suspense>
      </div>
    </>
  );
}
