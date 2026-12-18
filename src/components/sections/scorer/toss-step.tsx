"use client";

import { useState } from "react";
import { recordToss } from "@/app/m/[code]/score/actions";
import { TossCoin } from "@/components/sections/new-match/toss-coin";
import { Button } from "@/components/ui/button";
import type { PanelData } from "@/lib/scorer-view";
import { useScorerAction } from "./use-scorer-action";

/** For a match that was created before the toss: the scorer flips the coin and picks bat or bowl, then sets the openers. */
export function TossStep({ data }: { data: PanelData }) {
  const { run, pending, error } = useScorerAction();
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [decision, setDecision] = useState<"bat" | "bowl" | null>(null);
  const winner = winnerId === data.sides.a.id ? data.sides.a : winnerId === data.sides.b.id ? data.sides.b : null;

  return (
    <section className="frame grid gap-4 p-4 sm:p-6">
      <div>
        <span className="kicker">Before the first ball</span>
        <h2 className="mt-2 font-serif text-3xl leading-tight">Toss</h2>
        <p className="mt-1 text-sm text-muted">{data.matchTitle}. The toss was not recorded when the match was created.</p>
      </div>
      <TossCoin teamA={data.sides.a} teamB={data.sides.b} winnerId={winnerId} onWinner={setWinnerId} />
      {winner ? (
        <div className="grid gap-2 border-t border-dashed border-border pt-4">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">{winner.name} chooses to</p>
          <div className="grid grid-cols-2 gap-2">
            {(["bat", "bowl"] as const).map((choice) => (
              <Button key={choice} type="button" variant="ghost" onClick={() => setDecision(choice)} className={decision === choice ? "border-accent text-accent" : ""}>
                {choice === "bat" ? "Bat first" : "Bowl first"}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Button type="button" disabled={pending || !winnerId || !decision} onClick={() => run(() => recordToss(data.code, { winnerId: winnerId!, decision: decision! }))}>
        {pending ? "Saving..." : "Save toss and continue"}
      </Button>
    </section>
  );
}
