import { InfoCard } from "@/components/ui/info-card";

export function LiveScore({ code }: { code: string }) {
  return (
    <InfoCard title="Live score">
      Score, current batters, bowler and this over for match {code} appear here. Updates arrive over Supabase Realtime.
    </InfoCard>
  );
}
