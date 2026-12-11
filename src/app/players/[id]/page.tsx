import type { Metadata } from "next";
import { PlayerProfilePage } from "@/components/page/player-profile/page";

export const metadata: Metadata = { title: "Player" };

export default function Route({ params, searchParams }: PageProps<"/players/[id]">) {
  return <PlayerProfilePage params={params} searchParams={searchParams} />;
}
