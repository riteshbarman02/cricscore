"use client";

import { useState } from "react";
import type { DerivedView } from "@/lib/live-view";
import { buildCommentary } from "@/lib/scoring/commentary";
import type { ChipKind } from "@/lib/scoring/types";

const labelStyle: Record<ChipKind, string> = {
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

export function CommentaryTab({ view }: { view: DerivedView }) {
  const played = view.innings.filter((i) => i.hasOpeners);
  const [chosen, setChosen] = useState<number | null>(null);
  const shown = played.find((i) => i.number === chosen) ?? played[played.length - 1];

  if (!shown) return <p className="text-sm text-muted">Commentary starts with the first ball.</p>;

  const lines = buildCommentary({ entries: shown.entries, rules: shown.rules, target: shown.target, names: view.names });

  return (
    <div className="grid gap-4">
      {played.length > 1 ? (
        <div className="flex gap-2">
          {played.map((innings) => (
            <button
              key={innings.number}
              type="button"
              onClick={() => setChosen(innings.number)}
              className={`min-h-11 flex-1 rounded-md border px-3 text-sm font-semibold ${
                innings.number === shown.number ? "border-accent text-accent" : "border-border-strong text-muted"
              }`}
            >
              {innings.battingTeam.name}
            </button>
          ))}
        </div>
      ) : null}

      <ul className="grid gap-2">
        {lines.map((line) => (
          <li key={line.seq} className="frame grid grid-cols-[3.4rem_minmax(0,1fr)] items-start gap-3 p-3">
            <span className={`rounded-md border px-1 py-1 text-center font-mono text-sm font-semibold ${labelStyle[line.kind]}`}>{line.label}</span>
            <p className="text-[0.95rem] leading-snug text-muted">
              <span className={line.kind === "four" || line.kind === "six" || line.kind === "wicket" ? "text-foreground" : ""}>{line.text}</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
