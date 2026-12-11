import { PageHeading } from "@/components/ui/page-heading";
import { SettingsPanel } from "@/components/sections/admin-settings/settings-panel";

export function AdminSettingsPage() {
  return (
    <>
      <PageHeading title="Admin settings" description="Default rules, seasons, password and data export." />
      <SettingsPanel />
    </>
  );
}
