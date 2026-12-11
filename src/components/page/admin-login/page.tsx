import { PageHeading } from "@/components/ui/page-heading";
import { AdminLoginForm } from "@/components/sections/admin-login/admin-login-form";

export function AdminLoginPage() {
  return (
    <>
      <PageHeading title="Admin login" description="Enter the admin password to manage players, teams and matches." />
      <AdminLoginForm />
    </>
  );
}
