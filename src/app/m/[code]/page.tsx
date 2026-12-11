import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveMatchPage } from "@/components/page/live-match/page";
import { isMatchCode } from "@/lib/match-code";
import { loadMatchByCode, statusLabel } from "@/lib/match";

export async function generateMetadata({ params }: PageProps<"/m/[code]">): Promise<Metadata> {
  const { code } = await params;
  const match = isMatchCode(code) ? await loadMatchByCode(code) : null;
  if (!match) return { title: "Match not found" };
  const title = `${match.teamA.name} vs ${match.teamB.name}`;
  const description = match.resultText ?? `${statusLabel[match.status]} · ${match.overs} overs. Follow the score ball by ball.`;
  return { title, description, openGraph: { title, description, type: "website" }, twitter: { card: "summary_large_image", title, description } };
}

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
