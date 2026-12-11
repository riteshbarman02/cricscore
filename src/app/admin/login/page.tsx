import type { Metadata } from "next";
import { AdminLoginPage } from "@/components/page/admin-login/page";

export const metadata: Metadata = { title: "Admin login" };

export default function Route() {
  return <AdminLoginPage />;
}
