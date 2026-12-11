import { PageHeading } from "@/components/ui/page-heading";
import { LiveBanner } from "@/components/sections/home/live-banner";

export function HomePage() {
  return (
    <>
      <PageHeading title="Turf Cricket Scorer" description="Weekly turf matches: live scores, balanced teams and season stats." />
      <LiveBanner />
    </>
  );
}
