"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMatch, resetScorerPin } from "@/app/m/[code]/admin-actions";
import { Button } from "@/components/ui/button";
import { baseUrl, CopyButton, QrCard } from "@/components/sections/new-match/match-share";

/** What the admin can do with a match after it was created: get the QR codes again, change the PIN, or delete it. */
export function AdminTools({ code, teams }: { code: string; teams: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [pin, setPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const base = baseUrl();
  const publicUrl = `${base}/m/${code}`;
  const scorerUrl = `${base}/m/${code}/score`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${teams}: follow the live score ${publicUrl}`)}`;

  const newPin = () =>
    startTransition(async () => {
      const result = await resetScorerPin(code);
      if (result.ok) {
        setPin(result.pin ?? null);
        setError(null);
      } else setError(result.error);
    });

  const remove = () =>
    startTransition(async () => {
      const result = await deleteMatch(code);
      if (result.ok) router.replace("/matches");
      else setError(result.error);
    });

  return (
    <section className="grid gap-4" aria-label="Admin tools">
      <h2 className="font-serif text-2xl">Share and manage</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <QrCard title="Live score" note="Anyone who scans this follows the match live." url={publicUrl}>
          <div className="grid w-full gap-2 sm:grid-cols-2">
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-[var(--btn-bg)] px-4 py-2 text-[0.95rem] font-semibold text-[var(--btn-fg)]"
            >
              Share on WhatsApp
            </a>
            <CopyButton text={publicUrl} label="Copy link" />
          </div>
        </QrCard>

        <QrCard title="Scorer" note="Only the person scoring scans this, then enters the PIN." url={scorerUrl}>
          {pin ? (
            <div className="w-full rounded-xl border border-dashed border-amber/60 bg-input p-3">
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-amber">New scorer PIN, shown once</p>
              <p className="mt-1 font-mono text-4xl font-semibold tracking-[0.3em]">{pin}</p>
            </div>
          ) : (
            <p className="text-xs text-faint">The PIN is stored scrambled and can&apos;t be shown. Make a new one if it was lost.</p>
          )}
          <div className="grid w-full gap-2 sm:grid-cols-2">
            <Button type="button" variant="ghost" disabled={pending} onClick={newPin}>
              New PIN
            </Button>
            <CopyButton text={scorerUrl} label="Copy scorer link" />
          </div>
        </QrCard>
      </div>

      <div className="frame grid gap-3 p-4">
        <h3 className="text-sm font-semibold">Delete this match</h3>
        <p className="text-sm text-muted">Removes the match, its scorecard and every ball. Player stats update. The teams and players stay.</p>
        {confirming ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={pending} onClick={remove} className="!border-transparent !bg-[#e5484d] !text-white">
              {pending ? "Deleting..." : "Yes, delete it"}
            </Button>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </div>
        ) : (
          <Button type="button" variant="ghost" onClick={() => setConfirming(true)} className="justify-self-start text-danger">
            Delete match
          </Button>
        )}
        {error ? <p className="text-sm text-danger">{error}</p> : null}
      </div>
    </section>
  );
}
