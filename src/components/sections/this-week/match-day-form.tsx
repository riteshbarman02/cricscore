"use client";

import { useActionState } from "react";
import { createMatchDay, type WeekFormState } from "@/app/this-week/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";

export function MatchDayForm({ label }: { label: string }) {
  const [state, formAction, pending] = useActionState<WeekFormState, FormData>(createMatchDay, {});

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date (leave empty for today)">
          <input name="date" type="date" className={inputClass} />
        </Field>
        <Field label="Venue (optional)">
          <input name="venue" maxLength={80} className={inputClass} />
        </Field>
      </div>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Creating..." : label}
      </Button>
    </form>
  );
}
