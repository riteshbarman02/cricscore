import Link from "next/link";
import { InfoCard } from "@/components/ui/info-card";
import { isAdmin } from "@/lib/admin-auth";
import { isMatchCode } from "@/lib/match-code";
import { loadScorerData, scorerAccess } from "@/lib/scorer";
import { toPanelData } from "@/lib/scorer-view";
import { PinForm } from "./pin-form";
import { ScorerApp } from "./scorer-app";

export async function ScorerGate({ code }: { code: string }) {
  const data = isMatchCode(code) ? await loadScorerData(code) : null;

  if (!data) {
    return (
      <InfoCard title="Match not found">
        This scorer link doesn&apos;t match any game.{" "}
        <Link href="/matches" className="text-accent underline">
          See all matches
        </Link>
      </InfoCard>
    );
  }

  const title = `${data.match.teamA.name} vs ${data.match.teamB.name}`;
  const access = await scorerAccess(code);

  if (access !== "ok") {
    return <PinForm code={code} matchTitle={title} taken={access === "taken"} isAdmin={await isAdmin()} />;
  }

  return <ScorerApp data={toPanelData(data, code)} />;
}
