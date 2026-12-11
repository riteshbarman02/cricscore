import { requireAdmin } from "@/lib/admin-auth";
import { loadTeamLogos } from "@/lib/team-logos";
import { TeamLogoForm } from "./team-logo-form";

export async function SettingsPanel() {
  await requireAdmin();
  const logos = await loadTeamLogos();

  return (
    <div className="grid gap-5">
      <p className="max-w-[60ch] text-sm text-muted">
        Each match has two sides, Team A and Team B. Their pictures are set once here and used on every match card. Until you add
        one, a lettered badge is shown.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <TeamLogoForm side="a" current={logos.a} />
        <TeamLogoForm side="b" current={logos.b} />
      </div>
    </div>
  );
}
