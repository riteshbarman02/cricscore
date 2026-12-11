import { OverChips } from "@/components/sections/scorer/score-header";
import type { LiveSnapshot } from "@/lib/live-types";
import type { DerivedView } from "@/lib/live-view";
import { buildCommentary } from "@/lib/scoring/commentary";
import { buildReport } from "@/lib/scoring/scorecard";

const ballsFromOvers = (overs: string) => {
  const [whole, part] = overs.split(".").map(Number);
  return whole * 6 + (part || 0);
};

const statusLabel: Record<LiveSnapshot["status"], string> = {
  scheduled: "Not started",
  live: "Live",
  innings_break: "Innings break",
  completed: "Result",
  abandoned: "Abandoned",
};

export function LiveTab({ snapshot, view }: { snapshot: LiveSnapshot; view: DerivedView }) {
  const { current, innings, names } = view;
  const [teamA, teamB] = snapshot.teams;

  const scoreOf = (teamId: string) => {
    const inn = innings.find((i) => i.hasOpeners && i.battingTeam.id === teamId);
    return inn ? { total: inn.state.total, wickets: inn.state.wickets, overs: inn.state.overs, batting: current === inn && !inn.state.isOver } : null;
  };

  const state = current?.state;
  const ballsLeft = current ? current.rules.overs * 6 - (state?.legalBalls ?? 0) : 0;
  const need = current?.target != null && state ? current.target - state.total : null;
  const rrr = need !== null && need > 0 && ballsLeft > 0 ? ((need * 6) / ballsLeft).toFixed(2) : null;

  const report =
    current && current.hasOpeners
      ? buildReport({ entries: current.entries, rules: current.rules, target: current.target, names, squad: current.battingTeam.players.map((p) => p.id) })
      : null;

  const lastWicket = report?.fallOfWickets.at(-1);
  const lastOut = lastWicket ? report?.batting.find((b) => b.name === lastWicket.name && !b.notOut) : null;
  const partnership = state
    ? {
        runs: state.total - (lastWicket?.score ?? 0),
        balls: state.legalBalls - (lastWicket ? ballsFromOvers(lastWicket.overs) : 0),
      }
    : null;

  const recentOvers = (() => {
    if (!current) return [];
    const byOver = new Map<number, number>();
    for (const line of buildCommentary({ entries: current.entries, rules: current.rules, target: current.target, names })) {
      const over = Math.floor(Number(line.label)) + 1;
      byOver.set(over, (byOver.get(over) ?? 0) + line.runs);
    }
    return [...byOver.entries()].sort((a, b) => b[0] - a[0]).slice(0, 4);
  })();

  const line = (id: string | null) => state?.batting.find((b) => b.playerId === id);
  const bowlerLine = state?.bowling.find((b) => b.playerId === state.bowler);

  return (
    <div className="grid gap-4">
      <section className="frame grid gap-4 p-4 sm:p-6">
        <span className="kicker justify-self-center">{statusLabel[snapshot.status]}</span>

        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 text-center">
          {[teamA, teamB].map((team, index) => {
            const score = scoreOf(team.id);
            return (
              <div key={team.id} className={index === 1 ? "order-3" : "order-1"}>
                <div className="mx-auto mb-2 h-1 w-10 rounded-full" style={{ background: team.color, opacity: score?.batting ? 1 : 0.45 }} />
                <p className="font-serif text-xl leading-tight sm:text-2xl">{team.name}</p>
                {score ? (
                  <>
                    <p className="mt-1 font-serif text-4xl leading-none sm:text-5xl">
                      {score.total}/{score.wickets}
                    </p>
                    <p className="mt-1 font-mono text-xs text-faint">({score.overs} ov)</p>
                  </>
                ) : (
                  <p className="mt-2 font-mono text-xs uppercase tracking-[0.1em] text-faint">yet to bat</p>
                )}
              </div>
            );
          })}
          <span className="order-2 pt-6 font-mono text-xs uppercase tracking-[0.14em] text-faint">vs</span>
        </div>

        {snapshot.resultText ? <p className="text-center font-serif text-2xl text-accent">{snapshot.resultText}</p> : null}
        {snapshot.potmName ? (
          <p className="text-center text-sm text-muted">
            Player of the Match: <strong className="text-foreground">{snapshot.potmName}</strong>
          </p>
        ) : null}

        {current && state && snapshot.status !== "completed" ? (
          <div className="grid gap-1 border-t border-dashed border-border pt-3 text-center text-sm text-muted">
            <p>
              {current.battingTeam.name} batting · CRR <span className="text-foreground">{state.crr.toFixed(2)}</span>
              {rrr ? (
                <>
                  {" "}
                  · RRR <span className="text-accent">{rrr}</span>
                </>
              ) : null}
            </p>
            {need !== null ? (
              <p>
                {need > 0 ? (
                  <>
                    Need <strong className="text-foreground">{need}</strong> from <strong className="text-foreground">{ballsLeft}</strong> balls
                  </>
                ) : (
                  "Target reached"
                )}
              </p>
            ) : null}
          </div>
        ) : null}

        {!current ? (
          <p className="text-center text-sm text-faint">
            {snapshot.tossText ?? "Waiting for the toss."} Waiting for the scorer to start.
          </p>
        ) : null}
      </section>

      {current && state && !state.isOver ? (
        <section className="frame grid gap-3 p-4">
          <h2 className="font-serif text-xl">At the crease</h2>
          <div className="grid gap-1.5 text-[0.95rem]">
            {[
              { id: state.striker, star: true },
              { id: state.nonStriker, star: false },
            ].map(({ id, star }) => {
              const batter = line(id);
              return (
                <div key={star ? "s" : "n"} className="flex items-center justify-between gap-2">
                  <span className={star ? "font-semibold" : "text-muted"}>
                    {id ? names[id] : "-"}
                    {star ? <span className="ml-1 text-accent">*</span> : null}
                  </span>
                  <span className="font-mono text-sm">
                    {batter?.runs ?? 0} <span className="text-faint">({batter?.balls ?? 0})</span>
                    <span className="ml-2 text-faint">
                      {batter?.fours ?? 0}×4 {batter?.sixes ?? 0}×6
                    </span>
                  </span>
                </div>
              );
            })}
            <div className="flex items-center justify-between gap-2 border-t border-dashed border-border pt-1.5">
              <span className="text-muted">{state.bowler ? names[state.bowler] : "Next bowler to come"}</span>
              <span className="font-mono text-sm">
                {Math.floor((bowlerLine?.legalBalls ?? 0) / 6)}.{(bowlerLine?.legalBalls ?? 0) % 6}-{bowlerLine?.maidens ?? 0}-{bowlerLine?.runs ?? 0}-
                {bowlerLine?.wickets ?? 0}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-dashed border-border pt-3">
            <OverChips chips={state.thisOver} />
            {state.isFreeHit ? <span className="badge ml-auto !bg-amber/20 !text-amber">Free hit</span> : null}
          </div>
        </section>
      ) : null}

      {current && partnership ? (
        <section className="grid gap-3 sm:grid-cols-2">
          <div className="frame p-4">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-faint">Partnership</p>
            <p className="mt-1 font-serif text-3xl leading-none">
              {partnership.runs} <span className="font-sans text-base text-muted">({partnership.balls} balls)</span>
            </p>
          </div>
          <div className="frame p-4">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-faint">Last wicket</p>
            {lastWicket ? (
              <p className="mt-1 text-sm">
                <span className="font-semibold">{lastWicket.name}</span>{" "}
                <span className="text-muted">{lastOut?.howOut}</span>
                <span className="block font-mono text-xs text-faint">
                  {lastOut?.runs} ({lastOut?.balls}) · {lastWicket.score}/{lastWicket.wicketNo} at {lastWicket.overs} ov
                </span>
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted">None yet</p>
            )}
          </div>
        </section>
      ) : null}

      {recentOvers.length > 0 ? (
        <section className="frame p-4">
          <h2 className="mb-2 font-serif text-xl">Recent overs</h2>
          <ul className="flex flex-wrap gap-2">
            {recentOvers.map(([over, runs]) => (
              <li key={over} className="chip">
                Over {over} · {runs} run{runs === 1 ? "" : "s"}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
