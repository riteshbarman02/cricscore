import type { Metadata } from "next";
import { ThisWeekPage } from "@/components/page/this-week/page";

export const metadata: Metadata = { title: "This week" };

export default function Route() {
  return <ThisWeekPage />;
}
