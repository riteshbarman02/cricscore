import type { Metadata } from "next";
import { AdminSettingsPage } from "@/components/page/admin-settings/page";

export const metadata: Metadata = { title: "Admin settings" };

export default function Route() {
  return <AdminSettingsPage />;
}
