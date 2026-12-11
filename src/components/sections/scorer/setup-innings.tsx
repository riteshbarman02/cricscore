"use client";

import { useState } from "react";
import { setOpeners } from "@/app/m/[code]/score/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import type { PanelData } from "@/lib/scorer-view";
import { useScorerAction } from "./use-scorer-action";

export function SetupInnings({ data }: { data: PanelData }) {
  const { run, pending, error } = useScorerAction();
  const [striker, setStriker] = useState("");
  const [nonStriker, setNonStriker] = useState("");
  const [bowler, setBowler] = useState("");

  const ready = striker && nonStriker && bowler && striker !== nonStriker;
  const chase = data.target !== null && data.firstInnings;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => setOpeners(data.code, { striker, nonStriker, bowler }));
      }}
      className="frame grid gap-4 p-4 sm:p-6"
    >
      <div>
        <span className="kicker">Innings {data.inningsNumber}</span>
        <h2 className="mt-2 font-serif text-3xl leading-tight">{data.batting.name} to bat</h2>
        {chase ? (
          <p className="mt-1 text-sm text-muted">
            {data.firstInnings!.teamName} made {data.firstInnings!.total}/{data.firstInnings!.wickets}. {data.batting.name} need{" "}
            {data.target} to win from {data.overs} overs.
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted">{data.overs} overs. Pick the openers and the opening bowler.</p>
        )}
      </div>

      <Field label="Striker">
        <select value={striker} onChange={(event) => setStriker(event.target.value)} className={inputClass} required>
          <option value="">Choose...</option>
          {data.batting.players.map((player) => (
            <option key={player.id} value={player.id} disabled={player.id === nonStriker}>
              {player.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Non-striker">
        <select value={nonStriker} onChange={(event) => setNonStriker(event.target.value)} className={inputClass} required>
          <option value="">Choose...</option>
          {data.batting.players.map((player) => (
            <option key={player.id} value={player.id} disabled={player.id === striker}>
              {player.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label={`Opening bowler (${data.bowling.name})`}>
        <select value={bowler} onChange={(event) => setBowler(event.target.value)} className={inputClass} required>
          <option value="">Choose...</option>
          {data.bowling.players.map((player) => (
            <option key={player.id} value={player.id}>
              {player.name}
            </option>
          ))}
        </select>
      </Field>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending || !ready}>
        {pending ? "Starting..." : `Start innings ${data.inningsNumber}`}
      </Button>
    </form>
  );
}
