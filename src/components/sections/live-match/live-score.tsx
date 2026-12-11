import Link from "next/link";
import { InfoCard } from "@/components/ui/info-card";
import { loadLiveSnapshot } from "@/lib/live";
import { isMatchCode } from "@/lib/match-code";
import { LiveView } from "./live-view";

export async function LiveScore({ code }: { code: string }) {
  const snapshot = isMatchCode(code) ? await loadLiveSnapshot(code) : null;

  if (!snapshot) {
    return (
      <InfoCard title="Match not found">
        This link doesn&apos;t match any game. Check the QR code or ask the organiser for the link.{" "}
        <Link href="/matches" className="text-accent underline">
          See all matches
        </Link>
      </InfoCard>
    );
  }

  return <LiveView initial={snapshot} />;
}
