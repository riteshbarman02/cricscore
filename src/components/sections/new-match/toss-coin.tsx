"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type TossTeam = { id: string; name: string };

type TossCoinProps = {
  teamA: TossTeam;
  teamB: TossTeam;
  winnerId: string | null;
  onWinner: (teamId: string) => void;
};

const FLIP_MS = 1600;

/** Team A calls heads. The coin lands, and whoever called it right wins the toss. */
export function TossCoin({ teamA, teamB, winnerId, onWinner }: TossCoinProps) {
  const [angle, setAngle] = useState(0);
  const [flipping, setFlipping] = useState(false);
  const [landed, setLanded] = useState<"heads" | "tails" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const flip = () => {
    if (flipping) return;
    const heads = Math.random() < 0.5;
    setFlipping(true);
    setLanded(null);
    // always spin forward by 4 full turns, then settle on heads (0deg) or tails (180deg)
    setAngle((current) => Math.ceil(current / 360) * 360 + 1440 + (heads ? 0 : 180));
    timer.current = setTimeout(() => {
      setFlipping(false);
      setLanded(heads ? "heads" : "tails");
      onWinner(heads ? teamA.id : teamB.id);
    }, FLIP_MS);
  };

  const winner = winnerId === teamA.id ? teamA : winnerId === teamB.id ? teamB : null;

  return (
    <div className="grid gap-5">
      <div className="grid place-items-center py-2" style={{ perspective: 900 }}>
        <div
          aria-hidden
          className="relative size-28"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateY(${angle}deg)`,
            transition: flipping ? `transform ${FLIP_MS}ms cubic-bezier(0.2, 0.7, 0.2, 1)` : "none",
          }}
        >
          <span
            className="absolute inset-0 grid place-items-center rounded-full border-2 border-accent bg-solid font-serif text-5xl text-accent shadow-[0_0_30px_-8px_var(--accent)]"
            style={{ backfaceVisibility: "hidden" }}
          >
            H
          </span>
          <span
            className="absolute inset-0 grid place-items-center rounded-full border-2 border-amber bg-solid font-serif text-5xl text-amber"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            T
          </span>
        </div>
      </div>

      <p className="text-center text-sm text-muted" aria-live="polite">
        {flipping
          ? "Flipping..."
          : landed
            ? `It's ${landed}. ${winner?.name} won the toss.`
            : `${teamA.name} calls heads. ${teamB.name} gets tails.`}
      </p>

      <Button type="button" onClick={flip} disabled={flipping}>
        {landed ? "Flip again" : "Flip the coin"}
      </Button>

      <div className="border-t border-dashed border-border pt-4">
        <p className="mb-2 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-faint">Or record the toss by hand</p>
        <div className="grid grid-cols-2 gap-2">
          {[teamA, teamB].map((team) => (
            <Button
              key={team.id}
              type="button"
              variant="ghost"
              onClick={() => {
                setLanded(null);
                onWinner(team.id);
              }}
              className={winnerId === team.id && !landed ? "border-accent text-accent" : ""}
            >
              {team.name} won
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
