import { PageHeading } from "@/components/ui/page-heading";
import { TeamShuffle } from "@/components/sections/this-week/team-shuffle";

export function ThisWeekPage() {
  return (
    <>
      <PageHeading title="This week" description="Mark attendance, shuffle into balanced teams and create the match." />
      <TeamShuffle />
    </>
  );
}
