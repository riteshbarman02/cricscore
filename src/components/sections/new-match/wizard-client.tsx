"use client";

import { startTransition, useActionState, useState } from "react";
import { createMatch, type CreateMatchState } from "@/app/matches/new/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { ballTypes, parseSettings } from "@/lib/match-settings";
import { MatchShare } from "./match-share";
import { TossCoin } from "./toss-coin";

export type WizardTeam = { id: string; name: string; color: string; playerCount: number; players: string[] };

type Form = {
  overs: string;
  playersPerSide: string;
  ballType: string;
  widePenalty: string;
  noBallPenalty: string;
  freeHit: boolean;
  lastManStands: boolean;
  maxOversPerBowler: string;
  notes: string;
};

const steps = ["Teams", "Rules", "Toss"] as const;
const overChoices = [4, 6, 8, 10, 12, 20];

export function WizardClient({ teamA, teamB }: { teamA: WizardTeam; teamB: WizardTeam }) {
  const [state, formAction, pending] = useActionState<CreateMatchState, FormData>(createMatch, {});
  const [step, setStep] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [decision, setDecision] = useState<"bat" | "bowl" | null>(null);
  // After a match is created the share screen shows; "Create another" hides it and keeps the rules for the next one.
  const [shownCode, setShownCode] = useState<string | null>(null);
  const [form, setForm] = useState<Form>({
    overs: "6",
    playersPerSide: String(Math.max(2, Math.min(15, Math.min(teamA.playerCount, teamB.playerCount)))),
    ballType: "tennis",
    widePenalty: "1",
    noBallPenalty: "1",
    freeHit: true,
    lastManStands: false,
    maxOversPerBowler: "",
    notes: "",
  });

  if (state.created && state.created.code !== shownCode) {
    const created = state.created;
    return (
      <MatchShare
        code={created.code}
        pin={created.pin}
        teamA={teamA.name}
        teamB={teamB.name}
        tossPending={created.tossPending}
        onAnother={() => {
          setShownCode(created.code);
          setWinnerId(null);
          setDecision(null);
          setProblem(null);
          setStep(2);
        }}
      />
    );
  }

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((current) => ({ ...current, [key]: value }));

  const toFormData = () => {
    const data = new FormData();
    data.set("teamAId", teamA.id);
    data.set("teamBId", teamB.id);
    data.set("tossWinnerId", winnerId ?? "");
    data.set("tossDecision", decision ?? "");
    for (const [key, value] of Object.entries(form)) {
      if (typeof value === "boolean") {
        if (value) data.set(key, "on");
      } else {
        data.set(key, value);
      }
    }
    return data;
  };

  const next = () => {
    if (step === 1) {
      const check = parseSettings(Object.fromEntries(toFormData()));
      if (!check.ok) return setProblem(check.error);
    }
    setProblem(null);
    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  const create = (later = false) => {
    if (!later) {
      if (!winnerId) return setProblem("Do the toss first, or choose \"Decide the toss later\"");
      if (!decision) return setProblem("Choose bat or bowl");
    }
    setProblem(null);
    const data = toFormData();
    if (later) {
      data.set("tossWinnerId", "");
      data.set("tossDecision", "");
    }
    startTransition(() => formAction(data));
  };

  const winner = winnerId === teamA.id ? teamA : winnerId === teamB.id ? teamB : null;
  const error = problem ?? state.error;

  return (
    <div className="grid gap-5">
      <ol className="grid grid-cols-3 gap-2" aria-label="Progress">
        {steps.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            className={`rounded-md border px-2 py-2 text-center font-mono text-[0.7rem] uppercase tracking-[0.12em] ${
              index === step
                ? "border-accent text-accent"
                : index < step
                  ? "border-border-strong text-foreground"
                  : "border-border text-faint"
            }`}
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      <section className="frame grid gap-4 p-4 sm:p-6">
        {step === 0 ? (
          <>
            <h2 className="font-serif text-2xl">Teams</h2>
            <p className="text-sm text-muted">From this week&apos;s shuffle. To change them, go back to This week.</p>
            <div className="grid gap-3 md:grid-cols-2">
              {[teamA, teamB].map((team) => (
                <div key={team.id} className="rounded-md border border-border bg-input p-3">
                  <div className="mb-2 h-1 w-10 rounded-full" style={{ background: team.color }} />
                  <p className="font-serif text-xl">{team.name}</p>
                  <p className="mb-2 font-mono text-xs uppercase tracking-[0.1em] text-faint">{team.playerCount} players</p>
                  <p className="text-sm text-muted">{team.players.join(", ")}</p>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <h2 className="font-serif text-2xl">Match rules</h2>

            <div>
              <span className="mb-1.5 block font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">Overs</span>
              <div className="flex flex-wrap gap-2">
                {overChoices.map((overs) => (
                  <button
                    key={overs}
                    type="button"
                    onClick={() => set("overs", String(overs))}
                    className={`min-h-11 min-w-12 rounded-md border px-3 font-semibold ${
                      form.overs === String(overs) ? "border-accent text-accent" : "border-border-strong text-muted"
                    }`}
                  >
                    {overs}
                  </button>
                ))}
                <input
                  aria-label="Custom overs"
                  inputMode="numeric"
                  value={form.overs}
                  onChange={(event) => set("overs", event.target.value)}
                  className={`${inputClass} !w-24`}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Players per side">
                <input
                  inputMode="numeric"
                  value={form.playersPerSide}
                  onChange={(event) => set("playersPerSide", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Ball">
                <select value={form.ballType} onChange={(event) => set("ballType", event.target.value)} className={inputClass}>
                  {ballTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Runs for a wide">
                <input
                  inputMode="numeric"
                  value={form.widePenalty}
                  onChange={(event) => set("widePenalty", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Runs for a no-ball">
                <input
                  inputMode="numeric"
                  value={form.noBallPenalty}
                  onChange={(event) => set("noBallPenalty", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Max overs per bowler (empty = no limit)">
                <input
                  inputMode="numeric"
                  value={form.maxOversPerBowler}
                  onChange={(event) => set("maxOversPerBowler", event.target.value)}
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="grid gap-2">
              {(
                [
                  ["freeHit", "Free hit after a no-ball"],
                  ["lastManStands", "Last man stands (the last batter keeps batting alone)"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border bg-input px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(event) => set(key, event.target.checked)}
                    className="size-5 accent-[var(--accent)]"
                  />
                  {label}
                </label>
              ))}
            </div>

            <Field label="House rules (notes only, optional)">
              <textarea
                value={form.notes}
                onChange={(event) => set("notes", event.target.value)}
                rows={3}
                maxLength={500}
                placeholder="One tip, one hand. Wall counts as 2."
                className={inputClass}
              />
            </Field>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <h2 className="font-serif text-2xl">Toss</h2>
            <p className="text-sm text-muted">Not played yet? Create the match now. The scorer records the toss before the first ball.</p>
            <TossCoin teamA={teamA} teamB={teamB} winnerId={winnerId} onWinner={setWinnerId} />

            {winner ? (
              <div className="grid gap-2 border-t border-dashed border-border pt-4">
                <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">{winner.name} chooses to</p>
                <div className="grid grid-cols-2 gap-2">
                  {(["bat", "bowl"] as const).map((choice) => (
                    <Button
                      key={choice}
                      type="button"
                      variant="ghost"
                      onClick={() => setDecision(choice)}
                      className={decision === choice ? "border-accent text-accent" : ""}
                    >
                      {choice === "bat" ? "Bat first" : "Bowl first"}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        ) : null}

        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}

        <div className="flex gap-2">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={() => setStep((current) => current - 1)} disabled={pending}>
              Back
            </Button>
          ) : null}
          {step < steps.length - 1 ? (
            <Button type="button" onClick={next} className="flex-1">
              Next
            </Button>
          ) : (
            <Button type="button" onClick={() => create()} disabled={pending} className="flex-1">
              {pending ? "Creating..." : "Create match"}
            </Button>
          )}
        </div>
        {step === 2 ? (
          <Button type="button" variant="ghost" onClick={() => create(true)} disabled={pending}>
            Decide the toss later
          </Button>
        ) : null}
      </section>
    </div>
  );
}
