import type { Metadata } from "next";
import { LeaderboardsPage } from "@/components/page/leaderboards/page";

export const metadata: Metadata = { title: "Leaderboards" };

export default function Route({ searchParams }: PageProps<"/leaderboards">) {
  return <LeaderboardsPage searchParams={searchParams} />;
}
