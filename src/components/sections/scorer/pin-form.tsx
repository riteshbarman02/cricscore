"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { unlockAsAdmin, unlockWithPin } from "@/app/m/[code]/score/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { useScorerAction } from "./use-scorer-action";

type PinFormProps = {
  code: string;
  matchTitle: string;
  taken: boolean;
  isAdmin: boolean;
};

export function PinForm({ code, matchTitle, taken, isAdmin }: PinFormProps) {
  const router = useRouter();
  const { run, pending, error } = useScorerAction();
  const [pin, setPin] = useState("");

  const done = () => router.refresh();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => unlockWithPin(code, pin), done);
      }}
      className="frame mx-auto grid max-w-sm gap-4 p-5"
    >
      <div>
        <span className="kicker">Scorer</span>
        <h2 className="mt-2 font-serif text-2xl">{matchTitle}</h2>
      </div>

      {taken ? (
        <p className="rounded-md border border-dashed border-amber/60 bg-input p-3 text-sm text-amber">
          Another device took over scoring. This one is read-only. Enter the PIN to take it back.
        </p>
      ) : (
        <p className="text-sm text-muted">Enter the 4-digit PIN shown when the match was created.</p>
      )}

      <Field label="Scorer PIN">
        <input
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={4}
          placeholder="••••"
          className={`${inputClass} text-center font-mono text-2xl tracking-[0.5em]`}
        />
      </Field>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending || pin.length !== 4}>
        {pending ? "Checking..." : "Start scoring"}
      </Button>

      {isAdmin ? (
        <Button type="button" variant="ghost" disabled={pending} onClick={() => run(() => unlockAsAdmin(code), done)}>
          Score as admin
        </Button>
      ) : null}
    </form>
  );
}
