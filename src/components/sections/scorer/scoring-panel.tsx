"use client";

import { useEffect, useRef, useState } from "react";
import { chooseBatter, chooseBowler, endInnings, recordBall, swapStrike, undoLast, type BallPayload } from "@/app/m/[code]/score/actions";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type { PanelData } from "@/lib/scorer-view";
import type { InningsState } from "@/lib/scoring/types";
import { PlayerSheet } from "./player-sheet";
import { ScoreHeader } from "./score-header";
import { buzz, useScorerAction } from "./use-scorer-action";
import { WicketSheet } from "./wicket-sheet";

type SheetName = null | "wide" | "no_ball" | "bye" | "leg_bye" | "more" | "wicket" | "bowler" | "end";

const runButton = (n: number) =>
  `h-16 rounded-lg border text-3xl font-semibold transition active:scale-95 disabled:opacity-50 ${
    n === 4 ? "border-accent text-accent" : n === 6 ? "border-success text-success" : "border-border-strong text-foreground"
  } bg-input`;

const smallButton =
  "min-h-12 rounded-md border border-border-strong bg-input px-2 text-sm font-semibold transition active:scale-95 disabled:opacity-50";

/** Keeps the phone awake while scoring, and takes the lock again when the tab returns to the foreground. */
function useWakeLock(active: boolean) {
  const lock = useRef<WakeLockSentinel | null>(null);
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    const acquire = () => {
      navigator.wakeLock.request("screen").then((sentinel) => (lock.current = sentinel)).catch(() => {});
    };
    acquire();
    const onVisible = () => document.visibilityState === "visible" && acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      lock.current?.release().catch(() => {});
    };
  }, [active]);
}

export function ScoringPanel({ data, state }: { data: PanelData; state: InningsState }) {
  const { run, pending, error, clearError } = useScorerAction();
  const [sheet, setSheet] = useState<SheetName>(null);
  const [flash, setFlash] = useState<string | null>(null);
  useWakeLock(true);

  const needsBatter = state.needsNewBatter && !state.isOver;
  const needsBowler = state.needsNewBowler && !state.isOver;
  const blocked = pending || needsBatter || needsBowler;

  const close = () => {
    setSheet(null);
    clearError();
  };

  const send = (ball: BallPayload, label: string) => {
    buzz();
    run(() => recordBall(data.code, ball), () => {
      setSheet(null);
      setFlash(label);
      setTimeout(() => setFlash(null), 1400);
    });
  };

  const runs = (n: number) => send({ runsBat: n, extraType: "none", extraRuns: 0 }, n === 4 ? "FOUR" : n === 6 ? "SIX" : n === 0 ? "Dot ball" : `${n} run${n === 1 ? "" : "s"}`);

  const batters = data.batting.players.map((player) => {
    const line = state.batting.find((b) => b.playerId === player.id);
    const atCrease = player.id === state.striker || player.id === state.nonStriker;
    return {
      id: player.id,
      name: player.name,
      disabled: atCrease || Boolean(line?.out),
      note: line?.out ? "out" : atCrease ? "batting" : line ? `${line.runs} (${line.balls})` : undefined,
    };
  });

  const bowlers = data.bowling.players.map((player) => {
    const line = state.bowling.find((b) => b.playerId === player.id);
    const atOverStart = state.legalBalls > 0 && state.legalBalls % 6 === 0;
    const justBowled = atOverStart && state.lastOverBowler === player.id;
    const maxed = data.maxOversPerBowler !== null && (line?.legalBalls ?? 0) >= data.maxOversPerBowler * 6;
    const overs = line ? `${Math.floor(line.legalBalls / 6)}.${line.legalBalls % 6}-${line.maidens}-${line.runs}-${line.wickets}` : "";
    return {
      id: player.id,
      name: player.name,
      disabled: justBowled || maxed || (!needsBowler && player.id === state.bowler),
      note: justBowled ? "bowled last over" : maxed ? "max overs" : overs || undefined,
    };
  });

  const strikerName = data.batting.players.find((p) => p.id === state.striker)?.name ?? "Striker";
  const nonStrikerName = data.batting.players.find((p) => p.id === state.nonStriker)?.name ?? "Non-striker";

  return (
    <div className="grid gap-4">
      <ScoreHeader data={data} state={state} />

      <div className="relative">
        {flash ? (
          <div
            aria-live="polite"
            className="pointer-events-none absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border border-accent bg-solid px-4 py-1 font-serif text-xl text-accent shadow-lg"
          >
            {flash}
          </div>
        ) : null}

        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2, 3, 4, 6].map((n) => (
            <button key={n} type="button" disabled={blocked} onClick={() => runs(n)} className={runButton(n)}>
              {n}
            </button>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-5 gap-2">
          <button type="button" disabled={blocked} onClick={() => setSheet("wide")} className={smallButton}>
            WD
          </button>
          <button type="button" disabled={blocked} onClick={() => setSheet("no_ball")} className={smallButton}>
            NB
          </button>
          <button type="button" disabled={blocked} onClick={() => setSheet("bye")} className={smallButton}>
            BYE
          </button>
          <button type="button" disabled={blocked} onClick={() => setSheet("leg_bye")} className={smallButton}>
            LB
          </button>
          <button type="button" disabled={blocked} onClick={() => setSheet("more")} className={smallButton}>
            More
          </button>
        </div>

        <button
          type="button"
          disabled={blocked}
          onClick={() => setSheet("wicket")}
          className="mt-2 min-h-14 w-full rounded-lg border border-danger bg-danger/15 text-lg font-semibold text-danger transition active:scale-95 disabled:opacity-50"
        >
          Wicket
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="ghost" disabled={pending || !data.canUndo} onClick={() => run(() => undoLast(data.code))}>
          Undo
        </Button>
        <Button type="button" variant="ghost" disabled={blocked} onClick={() => run(() => swapStrike(data.code))}>
          Swap strike
        </Button>
        <Button type="button" variant="ghost" disabled={blocked} onClick={() => setSheet("bowler")}>
          Change bowler
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => setSheet("end")}>
          End innings
        </Button>
      </div>

      {error && sheet === null ? (
        <p role="alert" className="rounded-md border border-danger/60 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </p>
      ) : null}

      {/* extras and runs */}
      <Sheet open={sheet === "wide"} title="Wide" onClose={close}>
        <p className="mb-3 text-sm text-muted">Extra runs the batters ran, on top of the {data.widePenalty} for the wide.</p>
        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4].map((n) => (
            <button key={n} type="button" disabled={pending} className={smallButton} onClick={() => send({ runsBat: 0, extraType: "wide", extraRuns: data.widePenalty + n }, "Wide")}>
              +{n}
            </button>
          ))}
        </div>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      </Sheet>

      <Sheet open={sheet === "no_ball"} title="No-ball" onClose={close}>
        <p className="mb-2 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">Runs off the bat</p>
        <div className="grid grid-cols-7 gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map((n) => (
            <button key={n} type="button" disabled={pending} className={smallButton} onClick={() => send({ runsBat: n, extraType: "no_ball", extraRuns: data.noBallPenalty }, "No-ball")}>
              {n}
            </button>
          ))}
        </div>
        <p className="mb-2 mt-4 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">Or byes off a no-ball</p>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((n) => (
            <button key={n} type="button" disabled={pending} className={smallButton} onClick={() => send({ runsBat: 0, extraType: "no_ball", extraRuns: data.noBallPenalty + n }, "No-ball")}>
              {n} bye{n > 1 ? "s" : ""}
            </button>
          ))}
        </div>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      </Sheet>

      {(["bye", "leg_bye"] as const).map((kind) => (
        <Sheet key={kind} open={sheet === kind} title={kind === "bye" ? "Byes" : "Leg byes"} onClose={close}>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((n) => (
              <button key={n} type="button" disabled={pending} className={smallButton} onClick={() => send({ runsBat: 0, extraType: kind, extraRuns: n }, kind === "bye" ? `${n} bye${n > 1 ? "s" : ""}` : `${n} leg bye${n > 1 ? "s" : ""}`)}>
                {n}
              </button>
            ))}
          </div>
          {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        </Sheet>
      ))}

      <Sheet open={sheet === "more"} title="More" onClose={close}>
        <div className="grid grid-cols-3 gap-2">
          {[5, 7].map((n) => (
            <button key={n} type="button" disabled={pending} className={smallButton} onClick={() => runs(n)}>
              {n} runs
            </button>
          ))}
          <button type="button" disabled={pending} className={smallButton} onClick={() => send({ runsBat: 0, extraType: "penalty", extraRuns: 5 }, "5 penalty")}>
            Penalty 5
          </button>
        </div>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      </Sheet>

      {sheet === "wicket" ? (
        <WicketSheet
          open
          striker={{ id: state.striker ?? "", name: strikerName }}
          nonStriker={{ id: state.nonStriker ?? "", name: nonStrikerName }}
          fielders={data.bowling.players}
          widePenalty={data.widePenalty}
          noBallPenalty={data.noBallPenalty}
          pending={pending}
          error={error}
          onClose={close}
          onSubmit={(ball) => {
            // on a free hit only a run out or obstruction can dismiss the batter
            const protectedHit = state.isFreeHit && ball.wicket && ball.wicket.type !== "run_out" && ball.wicket.type !== "obstructing";
            send(ball, protectedHit ? "Free hit: not out" : "WICKET");
          }}
        />
      ) : null}

      <Sheet open={sheet === "end"} title="End this innings?" onClose={close}>
        <p className="mb-4 text-sm text-muted">
          {data.batting.name} will be closed on {state.total}/{state.wickets}. You can undo this straight afterwards.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="ghost" onClick={close}>
            Keep batting
          </Button>
          <Button type="button" disabled={pending} onClick={() => run(() => endInnings(data.code), () => setSheet(null))}>
            End innings
          </Button>
        </div>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      </Sheet>

      {/* prompts that cannot be skipped */}
      <PlayerSheet
        open={needsBatter}
        title="Next batter"
        players={batters}
        pending={pending}
        error={error}
        onPick={(id) => run(() => chooseBatter(data.code, id))}
      />
      <PlayerSheet
        open={needsBowler || sheet === "bowler"}
        title={needsBowler ? "Next bowler" : "Change bowler"}
        players={bowlers}
        pending={pending}
        error={error}
        onPick={(id) => run(() => chooseBowler(data.code, id), () => setSheet(null))}
        onClose={needsBowler ? undefined : close}
      />
    </div>
  );
}
