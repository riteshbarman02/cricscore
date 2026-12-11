"use client";

import { useState } from "react";
import type { BallPayload } from "@/app/m/[code]/score/actions";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type { PlayerRef } from "@/lib/scorer";
import type { WicketType } from "@/lib/scoring/types";

type Dismissal = { type: WicketType; label: string };

const dismissals: Dismissal[] = [
  { type: "bowled", label: "Bowled" },
  { type: "caught", label: "Caught" },
  { type: "lbw", label: "LBW" },
  { type: "run_out", label: "Run out" },
  { type: "stumped", label: "Stumped" },
  { type: "hit_wicket", label: "Hit wicket" },
  { type: "caught_bowled", label: "Caught & bowled" },
  { type: "obstructing", label: "Obstructing" },
];

type Delivery = "normal" | "wide" | "no_ball";

type WicketSheetProps = {
  open: boolean;
  striker: { id: string; name: string };
  nonStriker: { id: string; name: string };
  fielders: PlayerRef[];
  widePenalty: number;
  noBallPenalty: number;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (ball: BallPayload) => void;
};

const chip = (active: boolean) =>
  `min-h-11 rounded-md border px-3 text-sm font-semibold ${active ? "border-accent text-accent" : "border-border-strong text-muted"}`;

export function WicketSheet({ open, striker, nonStriker, fielders, widePenalty, noBallPenalty, pending, error, onClose, onSubmit }: WicketSheetProps) {
  const [type, setType] = useState<WicketType | null>(null);
  const [dismissedId, setDismissedId] = useState(striker.id);
  const [fielderId, setFielderId] = useState("");
  const [runs, setRuns] = useState(0);
  const [delivery, setDelivery] = useState<Delivery>("normal");

  const choosesBatter = type === "run_out" || type === "obstructing";
  const needsFielder = type === "caught" || type === "stumped";
  const allowsFielder = needsFielder || type === "run_out";
  const deliveries: Delivery[] = type === "run_out" ? ["normal", "wide", "no_ball"] : type === "stumped" ? ["normal", "wide"] : ["normal"];

  const ready = Boolean(type) && (!needsFielder || fielderId);

  const submit = () => {
    if (!type) return;
    const wicket = { type, dismissed: choosesBatter ? dismissedId : striker.id, ...(fielderId && allowsFielder ? { fielder: fielderId } : {}) };
    const completed = type === "run_out" ? runs : 0;
    if (delivery === "wide") {
      onSubmit({ runsBat: 0, extraType: "wide", extraRuns: widePenalty + completed, wicket });
    } else if (delivery === "no_ball") {
      onSubmit({ runsBat: completed, extraType: "no_ball", extraRuns: noBallPenalty, wicket });
    } else {
      onSubmit({ runsBat: completed, extraType: "none", extraRuns: 0, wicket });
    }
  };

  return (
    <Sheet open={open} title="Wicket" onClose={onClose}>
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-2">
          {dismissals.map((d) => (
            <button
              key={d.type}
              type="button"
              onClick={() => {
                setType(d.type);
                setDelivery("normal");
                setRuns(0);
              }}
              className={chip(type === d.type)}
            >
              {d.label}
            </button>
          ))}
        </div>

        {type && choosesBatter ? (
          <div>
            <p className="mb-1.5 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">Who is out?</p>
            <div className="grid grid-cols-2 gap-2">
              {[striker, nonStriker].map((batter) => (
                <button key={batter.id} type="button" onClick={() => setDismissedId(batter.id)} className={chip(dismissedId === batter.id)}>
                  {batter.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {type && allowsFielder ? (
          <div>
            <p className="mb-1.5 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">
              {type === "stumped" ? "Wicket-keeper" : type === "caught" ? "Caught by" : "Fielder (optional)"}
            </p>
            <select
              value={fielderId}
              onChange={(event) => setFielderId(event.target.value)}
              className="block min-h-11 w-full rounded-md border border-border-strong bg-input px-3 text-base"
            >
              <option value="">{needsFielder ? "Choose..." : "Not recorded"}</option>
              {fielders.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {type && deliveries.length > 1 ? (
          <div>
            <p className="mb-1.5 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">The ball was</p>
            <div className="grid grid-cols-3 gap-2">
              {deliveries.map((d) => (
                <button key={d} type="button" onClick={() => setDelivery(d)} className={chip(delivery === d)}>
                  {d === "normal" ? "Normal" : d === "wide" ? "Wide" : "No-ball"}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {type === "run_out" ? (
          <div>
            <p className="mb-1.5 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">Runs completed first</p>
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((n) => (
                <button key={n} type="button" onClick={() => setRuns(n)} className={chip(runs === n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}

        <Button type="button" disabled={!ready || pending} onClick={submit} className="!bg-danger !text-white">
          {pending ? "Saving..." : "Confirm wicket"}
        </Button>
      </div>
    </Sheet>
  );
}
