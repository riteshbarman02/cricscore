import type { Metadata } from "next";
import { NewMatchPage } from "@/components/page/new-match/page";

export const metadata: Metadata = { title: "New match" };

export default function Route() {
  return <NewMatchPage />;
}
