"use client";

import { useActionState, useEffect, useRef } from "react";
import type { PlayerFormState } from "@/app/players/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { battingStyles, bowlingStyles, playerRoles, type Player } from "@/lib/players";

type PlayerFormProps = {
  action: (previous: PlayerFormState, formData: FormData) => Promise<PlayerFormState>;
  player?: Player;
  submitLabel: string;
  onSaved?: () => void;
  onCancel?: () => void;
};

export function PlayerForm({ action, player, submitLabel, onSaved, onCancel }: PlayerFormProps) {
  const [state, formAction, pending] = useActionState<PlayerFormState, FormData>(action, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state.saved) return;
    if (!player) formRef.current?.reset();
    onSaved?.();
  }, [state, player, onSaved]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      {player ? <input type="hidden" name="id" value={player.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Name">
          <input name="name" required defaultValue={player?.name} className={inputClass} />
        </Field>
        <Field label="Nickname (optional)">
          <input name="nickname" defaultValue={player?.nickname ?? ""} className={inputClass} />
        </Field>
        <Field label="Rating (1 to 10)">
          <input
            name="skill_rating"
            type="number"
            min={1}
            max={10}
            step={0.5}
            required
            defaultValue={player?.skill_rating ?? 5}
            className={inputClass}
          />
        </Field>
        <Field label="Role">
          <select name="role" defaultValue={player?.role ?? "batter"} className={inputClass}>
            {playerRoles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Batting">
          <select name="batting_style" defaultValue={player?.batting_style ?? "RHB"} className={inputClass}>
            {battingStyles.map((style) => (
              <option key={style} value={style}>
                {style}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Bowling">
          <select name="bowling_style" defaultValue={player?.bowling_style ?? "none"} className={inputClass}>
            {bowlingStyles.map((style) => (
              <option key={style} value={style}>
                {style}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
