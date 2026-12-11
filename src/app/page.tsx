import type { Metadata } from "next";
import { HomePage } from "@/components/page/home/page";

export const metadata: Metadata = { title: "Cricket Champs" };

export default function Route() {
  return <HomePage />;
}
