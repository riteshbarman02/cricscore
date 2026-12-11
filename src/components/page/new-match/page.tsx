import { PageHeading } from "@/components/ui/page-heading";
import { MatchWizard } from "@/components/sections/new-match/match-wizard";

export function NewMatchPage() {
  return (
    <>
      <PageHeading title="New match" description="Teams, settings, toss and QR codes in under a minute." />
      <MatchWizard />
    </>
  );
}
