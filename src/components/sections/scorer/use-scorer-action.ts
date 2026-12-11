"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/app/m/[code]/score/actions";

/** Runs a scorer server action, keeps one tap in flight at a time, and surfaces any error. */
export function useScorerAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (action: () => Promise<ActionResult>, onDone?: () => void) => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        onDone?.();
        return;
      }
      setError(result.error);
      // Lost the lock or the login: reload so the PIN screen takes over.
      if (/took over|Enter the PIN/i.test(result.error)) router.refresh();
    });
  };

  return { run, pending, error, clearError: () => setError(null) };
}

export const buzz = () => {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(15);
};
