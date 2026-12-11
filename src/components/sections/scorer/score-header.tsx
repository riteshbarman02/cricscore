import type { PanelData } from "@/lib/scorer-view";
import type { BallChip, InningsState } from "@/lib/scoring/types";

const chipStyle: Record<BallChip["kind"], string> = {
  dot: "border-border text-faint",
  run: "border-border-strong text-foreground",
  four: "border-accent text-accent",
  six: "border-success text-success",
  wicket: "border-danger bg-danger/15 text-danger",
  wide: "border-amber text-amber",
  no_ball: "border-amber text-amber",
  bye: "border-border-strong text-muted",
  leg_bye: "border-border-strong text-muted",
};

export function OverChips({ chips }: { chips: BallChip[] }) {
  if (chips.length === 0) return <p className="font-mono text-xs uppercase tracking-[0.12em] text-faint">New over</p>;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="This over">
      {chips.map((chip) => (
        <li
          key={chip.seq}
          className={`grid h-9 min-w-9 place-items-center rounded-full border px-2 font-mono text-sm font-semibold ${chipStyle[chip.kind]}`}
        >
          {chip.label}
        </li>
      ))}
    </ul>
  );
}

const bowlerOvers = (legalBalls: number) => `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

export function ScoreHeader({ data, state }: { data: PanelData; state: InningsState }) {
  const names = new Map([...data.batting.players, ...data.bowling.players].map((p) => [p.id, p.name]));
  const name = (id: string | null) => (id ? (names.get(id) ?? "?") : "-");
  const line = (id: string | null) => state.batting.find((b) => b.playerId === id);
  const bowlerLine = state.bowling.find((b) => b.playerId === state.bowler);

  const ballsLeft = data.overs * 6 - state.legalBalls;
  const need = data.target !== null ? data.target - state.total : null;
  const rrr = need !== null && need > 0 && ballsLeft > 0 ? ((need * 6) / ballsLeft).toFixed(2) : null;

  return (
    <section className="frame grid gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="kicker">
            {data.batting.name} batting · innings {data.inningsNumber}
          </span>
          <p className="mt-2 font-serif text-[4rem] leading-none tracking-tight">
            {state.total}/{state.wickets}
            <span className="ml-2 font-sans text-lg font-normal text-muted">
              ({state.overs}/{data.overs})
            </span>
          </p>
        </div>
        <div className="text-right font-mono text-xs uppercase tracking-[0.1em] text-faint">
          <p>CRR {state.crr.toFixed(2)}</p>
          {rrr ? <p className="mt-1 text-accent">RRR {rrr}</p> : null}
        </div>
      </div>

      {need !== null ? (
        <p className="text-sm text-muted">
          {need > 0 ? (
            <>
              Need <strong className="text-foreground">{need}</strong> from <strong className="text-foreground">{ballsLeft}</strong> balls
            </>
          ) : (
            "Target reached"
          )}
        </p>
      ) : null}

      <div className="grid gap-1.5 border-t border-dashed border-border pt-3 text-[0.95rem]">
        {[
          { id: state.striker, star: true },
          { id: state.nonStriker, star: false },
        ].map(({ id, star }) => {
          const batter = line(id);
          return (
            <div key={star ? "striker" : "non-striker"} className="flex items-center justify-between gap-2">
              <span className={star ? "font-semibold" : "text-muted"}>
                {name(id)}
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
          <span className="text-muted">{name(state.bowler)}</span>
          <span className="font-mono text-sm">
            {bowlerOvers(bowlerLine?.legalBalls ?? 0)}-{bowlerLine?.maidens ?? 0}-{bowlerLine?.runs ?? 0}-{bowlerLine?.wickets ?? 0}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <OverChips chips={state.thisOver} />
        {state.isFreeHit ? <span className="badge ml-auto !bg-amber/20 !text-amber">Free hit</span> : null}
      </div>
    </section>
  );
}
