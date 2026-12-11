import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveMatchPage } from "@/components/page/live-match/page";

export const metadata: Metadata = { title: "Live match" };

async function MatchContent({ params }: { params: PageProps<"/m/[code]">["params"] }) {
  const { code } = await params;
  return <LiveMatchPage code={code} />;
}

export default function Route({ params }: PageProps<"/m/[code]">) {
  return (
    <Suspense fallback={null}>
      <MatchContent params={params} />
    </Suspense>
  );
}
