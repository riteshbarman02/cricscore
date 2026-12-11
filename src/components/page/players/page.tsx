import { Suspense } from "react";
import { PlayerList } from "@/components/sections/players/player-list";
import { PageHeading } from "@/components/ui/page-heading";

export function PlayersPage() {
  return (
    <>
      <PageHeading title="Players" description="The shared pool of 20-30 players with roles and ratings." />
      <Suspense fallback={<p className="text-sm text-muted">Loading players...</p>}>
        <PlayerList />
      </Suspense>
    </>
  );
}
