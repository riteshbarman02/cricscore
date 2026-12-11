import type { Metadata } from "next";
import { HomePage } from "@/components/page/home/page";

export const metadata: Metadata = { title: "Turf Cricket Scorer" };

export default function Route() {
  return <HomePage />;
}
