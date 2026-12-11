import { Suspense } from "react";
import { SettingsPanel } from "@/components/sections/admin-settings/settings-panel";
import { PageHeading } from "@/components/ui/page-heading";

export function AdminSettingsPage() {
  return (
    <>
      <PageHeading kicker="Admin" title="Settings" description="Team pictures for every match." />
      <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
        <SettingsPanel />
      </Suspense>
    </>
  );
}
