"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { resizeToSquare } from "@/lib/image-resize";

export type PhotoChoice = {
  /** The shrunken photo to upload, or null if the picture is unchanged. */
  blob: Blob | null;
  /** True when the admin asked to delete the existing picture. */
  remove: boolean;
};

type PhotoFieldProps = {
  label: string;
  /** The current picture's address, if there is one. */
  current: string | null;
  /** What to show when there is no picture (an illustrated placeholder). */
  placeholder: ReactNode;
  /** "user" opens the front (selfie) camera on a phone, "environment" the back one. */
  camera?: "user" | "environment";
  rounded?: "full" | "squircle";
  onChange: (choice: PhotoChoice) => void;
};

const button =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-border-strong bg-white/5 px-3 text-sm font-semibold text-foreground transition hover:border-accent disabled:opacity-50";

/**
 * Lets an admin set a picture by taking a photo with the camera or by uploading one from the
 * device. The photo is shrunk to a small square right here, so nothing large is ever sent.
 */
export function PhotoField({ label, current, placeholder, camera = "user", rounded = "full", onChange }: PhotoFieldProps) {
  const cameraInput = useRef<HTMLInputElement>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // free the temporary preview address when it changes or the field goes away
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await resizeToSquare(file);
      setPreview(URL.createObjectURL(blob));
      setRemoved(false);
      onChange({ blob, remove: false });
    } catch {
      setError("That file could not be used as a photo.");
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setPreview(null);
    setRemoved(true);
    setError(null);
    onChange({ blob: null, remove: true });
  };

  const shown = preview ?? (removed ? null : current);
  const frame = rounded === "full" ? "rounded-full" : "rounded-[28%]";

  return (
    <div className="grid gap-2">
      <span className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">{label}</span>
      <div className="flex items-center gap-4">
        <span className={`relative inline-block size-20 flex-none overflow-hidden bg-white/10 ring-1 ring-white/25 ${frame}`}>
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview or a stored picture
            <img src={shown} alt="" className="size-full object-cover" />
          ) : (
            placeholder
          )}
        </span>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={button} disabled={busy} onClick={() => cameraInput.current?.click()}>
            Take photo
          </button>
          <button type="button" className={button} disabled={busy} onClick={() => uploadInput.current?.click()}>
            Upload photo
          </button>
          {shown ? (
            <button type="button" className={`${button} text-danger`} disabled={busy} onClick={clear}>
              Remove
            </button>
          ) : null}
        </div>
      </div>

      {/* two hidden inputs: one asks the phone for its camera, the other opens the photo library */}
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture={camera}
        hidden
        onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <input
        ref={uploadInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {busy ? <p className="text-xs text-muted">Preparing photo...</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
