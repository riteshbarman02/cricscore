import type { Metadata } from "next";
import { Suspense } from "react";
import { ScorerPage } from "@/components/page/scorer/page";

export const metadata: Metadata = { title: "Scorer" };

async function ScorerContent({ params }: { params: PageProps<"/m/[code]/score">["params"] }) {
  const { code } = await params;
  return <ScorerPage code={code} />;
}

export default function Route({ params }: PageProps<"/m/[code]/score">) {
  return (
    <Suspense fallback={null}>
      <ScorerContent params={params} />
    </Suspense>
  );
}
