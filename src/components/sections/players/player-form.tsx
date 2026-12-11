"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { PlayerFormState } from "@/app/players/actions";
import { AvatarPlaceholder } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { PhotoField, type PhotoChoice } from "@/components/ui/photo-field";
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
  const [photo, setPhoto] = useState<PhotoChoice>({ blob: null, remove: false });
  // changing the key starts a fresh photo picker after a player has been added
  const [pickerKey, setPickerKey] = useState(0);

  // After a player is added, start over with an empty photo picker (state is adjusted while rendering).
  const [handled, setHandled] = useState<PlayerFormState | null>(null);
  if (state.saved && handled !== state) {
    setHandled(state);
    if (!player) {
      setPhoto({ blob: null, remove: false });
      setPickerKey((key) => key + 1);
    }
  }

  useEffect(() => {
    if (!state.saved) return;
    if (!player) formRef.current?.reset();
    onSaved?.();
  }, [state, player, onSaved]);

  return (
    <form
      ref={formRef}
      // Submitted by hand so the small, already-shrunk photo can ride along with the fields.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (photo.blob) data.set("photo", photo.blob, "photo.jpg");
        else if (photo.remove) data.set("removePhoto", "1");
        startTransition(() => formAction(data));
      }}
      className="space-y-4"
    >
      {player ? <input type="hidden" name="id" value={player.id} /> : null}

      <PhotoField
        key={pickerKey}
        label="Photo"
        current={player?.photo_url ?? null}
        placeholder={<AvatarPlaceholder className="size-full" />}
        camera="user"
        onChange={setPhoto}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Name">
          <input name="name" required defaultValue={player?.name} className={inputClass} />
        </Field>
        <Field label="Nickname (optional)">
          <input name="nickname" defaultValue={player?.nickname ?? ""} className={inputClass} />
        </Field>
        <Field label="Rating (1 to 10)">
          <input name="skill_rating" type="number" min={1} max={10} step={0.5} required defaultValue={player?.skill_rating ?? 5} className={inputClass} />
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

      {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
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
