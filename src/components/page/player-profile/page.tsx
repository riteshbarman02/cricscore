import { Suspense } from "react";
import { PlayerStats } from "@/components/sections/player-profile/player-stats";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export function PlayerProfilePage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading player...</p>}>
      <PlayerStats params={params} searchParams={searchParams} />
    </Suspense>
  );
}
