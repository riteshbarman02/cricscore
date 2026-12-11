import type { Metadata } from "next";
import { PlayersPage } from "@/components/page/players/page";

export const metadata: Metadata = { title: "Players" };

export default function Route() {
  return <PlayersPage />;
}
