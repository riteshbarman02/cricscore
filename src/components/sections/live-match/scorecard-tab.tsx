import type { DerivedView } from "@/lib/live-view";
import { buildReport } from "@/lib/scoring/scorecard";

const cols = "grid grid-cols-[minmax(0,1fr)_2.4rem_2.4rem_1.8rem_1.8rem_3.2rem] items-baseline gap-x-2";
const bowlCols = "grid grid-cols-[minmax(0,1fr)_2.6rem_1.8rem_2.4rem_1.8rem_3rem] items-baseline gap-x-2";
const head = "font-mono text-[0.65rem] uppercase tracking-[0.12em] text-faint";

export function ScorecardTab({ view }: { view: DerivedView }) {
  const played = view.innings.filter((i) => i.hasOpeners);
  if (played.length === 0) return <p className="text-sm text-muted">The scorecard appears once the first ball is bowled.</p>;

  return (
    <div className="grid gap-5">
      {played.map((innings) => {
        const report = buildReport({
          entries: innings.entries,
          rules: innings.rules,
          target: innings.target,
          names: view.names,
          squad: innings.battingTeam.players.map((p) => p.id),
        });
        return (
          <section key={innings.number} className="frame grid gap-4 p-4">
            <header className="flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-2xl leading-tight">{innings.battingTeam.name}</h2>
              <p className="font-serif text-2xl">
                {report.total}/{report.wickets} <span className="font-sans text-sm text-muted">({report.overs} ov)</span>
              </p>
            </header>

            <div>
              <div className={`${cols} ${head} border-b border-border pb-1`}>
                <span>Batter</span>
                <span className="text-right">R</span>
                <span className="text-right">B</span>
                <span className="text-right">4s</span>
                <span className="text-right">6s</span>
                <span className="text-right">SR</span>
              </div>
              {report.batting.map((row) => (
                <div key={row.playerId} className={`${cols} border-b border-dashed border-border py-2`}>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{row.name}</p>
                    <p className={`truncate text-xs ${row.notOut ? "text-accent" : "text-faint"}`}>{row.howOut}</p>
                  </div>
                  <span className="text-right font-mono font-semibold">{row.runs}</span>
                  <span className="text-right font-mono text-muted">{row.balls}</span>
                  <span className="text-right font-mono text-muted">{row.fours}</span>
                  <span className="text-right font-mono text-muted">{row.sixes}</span>
                  <span className="text-right font-mono text-xs text-faint">{row.strikeRate.toFixed(1)}</span>
                </div>
              ))}
              <p className="mt-2 text-sm text-muted">
                Extras <span className="font-mono text-foreground">{report.extras.total}</span>
                <span className="font-mono text-xs text-faint">
                  {" "}
                  (wd {report.extras.wide}, nb {report.extras.no_ball}, b {report.extras.bye}, lb {report.extras.leg_bye}
                  {report.extras.penalty ? `, pen ${report.extras.penalty}` : ""})
                </span>
              </p>
              {report.didNotBat.length > 0 ? <p className="mt-1 text-sm text-faint">Did not bat: {report.didNotBat.join(", ")}</p> : null}
            </div>

            {report.fallOfWickets.length > 0 ? (
              <div>
                <p className={`${head} mb-1`}>Fall of wickets</p>
                <p className="text-sm text-muted">
                  {report.fallOfWickets.map((f) => `${f.score}-${f.wicketNo} (${f.name}, ${f.overs} ov)`).join("  ·  ")}
                </p>
              </div>
            ) : null}

            <div>
              <p className={`${head} mb-1`}>{innings.bowlingTeam.name} bowling</p>
              <div className={`${bowlCols} ${head} border-b border-border pb-1`}>
                <span>Bowler</span>
                <span className="text-right">O</span>
                <span className="text-right">M</span>
                <span className="text-right">R</span>
                <span className="text-right">W</span>
                <span className="text-right">Econ</span>
              </div>
              {report.bowling.map((row) => (
                <div key={row.playerId} className={`${bowlCols} border-b border-dashed border-border py-2`}>
                  <span className="truncate font-medium">{row.name}</span>
                  <span className="text-right font-mono text-muted">{row.overs}</span>
                  <span className="text-right font-mono text-muted">{row.maidens}</span>
                  <span className="text-right font-mono text-muted">{row.runs}</span>
                  <span className="text-right font-mono font-semibold">{row.wickets}</span>
                  <span className="text-right font-mono text-xs text-faint">{row.economy.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
