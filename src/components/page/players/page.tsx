import { PageHeading } from "@/components/ui/page-heading";
import { PlayerList } from "@/components/sections/players/player-list";

export function PlayersPage() {
  return (
    <>
      <PageHeading title="Players" description="The shared pool of 20-30 players with roles and ratings." />
      <PlayerList />
    </>
  );
}
