import { InfoCard } from "@/components/ui/info-card";

export function ScoringPanel({ code }: { code: string }) {
  return (
    <InfoCard title="Scoring panel">
      After the 4-digit PIN check, the ball-by-ball buttons for match {code} go here: runs, extras, wickets, undo and edit.
    </InfoCard>
  );
}
