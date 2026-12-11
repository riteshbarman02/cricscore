import { PageHeading } from "@/components/ui/page-heading";
import { LiveScore } from "@/components/sections/live-match/live-score";

export function LiveMatchPage({ code }: { code: string }) {
  return (
    <>
      <PageHeading title="Live match" description="Public view for everyone who scans the QR code." />
      <LiveScore code={code} />
    </>
  );
}
