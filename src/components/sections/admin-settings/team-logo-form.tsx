"use client";

import { startTransition, useActionState, useState } from "react";
import { updateTeamLogo, type TeamLogoState } from "@/app/admin/settings/actions";
import { Button } from "@/components/ui/button";
import { PhotoField, type PhotoChoice } from "@/components/ui/photo-field";
import { TeamLogoPlaceholder } from "@/components/ui/team-logo";

type TeamLogoFormProps = {
  side: "a" | "b";
  current: string | null;
};

export function TeamLogoForm({ side, current }: TeamLogoFormProps) {
  const [state, formAction, pending] = useActionState<TeamLogoState, FormData>(updateTeamLogo, {});
  const [photo, setPhoto] = useState<PhotoChoice>({ blob: null, remove: false });
  const letter = side === "a" ? "A" : "B";
  const changed = Boolean(photo.blob) || photo.remove;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData();
        data.set("side", side);
        if (photo.blob) data.set("photo", photo.blob, "logo.jpg");
        else if (photo.remove) data.set("removePhoto", "1");
        startTransition(() => formAction(data));
      }}
      className="frame grid gap-4 p-4"
    >
      <h2 className="font-serif text-2xl leading-tight">Team {letter}</h2>
      <PhotoField
        label={`Team ${letter} picture`}
        current={current}
        placeholder={<TeamLogoPlaceholder side={letter} className="size-full" />}
        camera="environment"
        rounded="squircle"
        onChange={setPhoto}
      />
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      {state.saved ? (
        <p role="status" className="text-sm text-success">
          Saved.
        </p>
      ) : null}
      <Button type="submit" disabled={pending || !changed}>
        {pending ? "Saving..." : "Save picture"}
      </Button>
    </form>
  );
}
