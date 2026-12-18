"use client";

import Link from "next/link";
import { startSecondInnings, undoLast } from "@/app/m/[code]/score/actions";
import { Button } from "@/components/ui/button";
import type { PanelData } from "@/lib/scorer-view";
import { ScoringPanel } from "./scoring-panel";
import { SetupInnings } from "./setup-innings";
import { TossStep } from "./toss-step";
import { useScorerAction } from "./use-scorer-action";

function UndoButton({ data }: { data: PanelData }) {
  const { run, pending, error } = useScorerAction();
  if (!data.canUndo) return null;
  return (
    <div className="grid gap-2">
      <Button type="button" variant="ghost" disabled={pending} onClick={() => run(() => undoLast(data.code))}>
        Undo last ball
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function InningsBreak({ data }: { data: PanelData }) {
  const { run, pending, error } = useScorerAction();
  const first = data.firstInnings;
  const ballsTotal = data.overs * 6;
  return (
    <div className="grid gap-4">
      <section className="frame grid gap-3 p-5 text-center">
        <span className="kicker justify-self-center">Innings break</span>
        <p className="font-serif text-5xl leading-none">
          {first?.total}/{first?.wickets}
        </p>
        <p className="text-sm text-muted">
          {first?.teamName} in {first?.overs} overs
        </p>
        <p className="font-serif text-2xl text-accent">
          {data.batting.name} need {data.target} to win
        </p>
        <p className="text-sm text-faint">from {data.overs} overs ({ballsTotal} balls)</p>
      </section>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Button type="button" disabled={pending} onClick={() => run(() => startSecondInnings(data.code))}>
        {pending ? "Starting..." : "Start second innings"}
      </Button>
      <UndoButton data={data} />
    </div>
  );
}

function MatchDone({ data }: { data: PanelData }) {
  return (
    <div className="grid gap-4">
      <section className="frame grid gap-3 p-5 text-center">
        <span className="kicker justify-self-center">Match complete</span>
        <p className="font-serif text-3xl leading-tight text-accent">{data.result ?? "Match complete"}</p>
        <p className="text-sm text-muted">{data.matchTitle}</p>
      </section>
      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          href={`/m/${data.code}`}
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-border-strong px-4 py-2 font-semibold hover:border-accent"
        >
          Open live page
        </Link>
        <Link
          href="/matches"
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-border-strong px-4 py-2 font-semibold hover:border-accent"
        >
          All matches
        </Link>
      </div>
      <UndoButton data={data} />
    </div>
  );
}

export function ScorerApp({ data }: { data: PanelData }) {
  if (data.phase === "setup" && data.tossPending) return <TossStep data={data} />;
  if (data.phase === "setup") return <SetupInnings data={data} />;
  if (data.phase === "break") return <InningsBreak data={data} />;
  if (data.phase === "done") return <MatchDone data={data} />;
  if (!data.state) return <SetupInnings data={data} />;
  return <ScoringPanel data={data} state={data.state} />;
}
