import type { Metadata } from "next";
import { MatchesPage } from "@/components/page/matches/page";

export const metadata: Metadata = { title: "Matches" };

export default function Route() {
  return <MatchesPage />;
}
