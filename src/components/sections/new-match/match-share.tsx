"use client";

import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { siteUrl } from "@/lib/site";

type MatchShareProps = {
  code: string;
  pin: string;
  teamA: string;
  teamB: string;
  tossPending?: boolean;
  /** Hides this screen so the admin can create the next match of the day. */
  onAnother?: () => void;
};

/** The configured site URL, or this browser's own address when that is still localhost (so a phone can scan it). */
export function baseUrl() {
  const local = /localhost|127\.0\.0\.1/.test(siteUrl);
  if (local && typeof window !== "undefined" && !/localhost|127\.0\.0\.1/.test(window.location.hostname)) {
    return window.location.origin;
  }
  return siteUrl.replace(/\/$/, "");
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
    >
      {copied ? "Copied" : label}
    </Button>
  );
}

export function QrCard({ title, note, url, children }: { title: string; note: string; url: string; children?: React.ReactNode }) {
  return (
    <section className="frame grid justify-items-center gap-3 p-5 text-center">
      <h3 className="font-serif text-2xl">{title}</h3>
      <p className="text-sm text-muted">{note}</p>
      <div className="rounded-md bg-cream p-2">
        <QRCodeSVG value={url} size={176} level="M" marginSize={1} fgColor="#0b2316" bgColor="#f4efe6" />
      </div>
      <p className="max-w-full break-all font-mono text-xs text-faint">{url}</p>
      {children}
    </section>
  );
}

export function MatchShare({ code, pin, teamA, teamB, tossPending, onAnother }: MatchShareProps) {
  const base = baseUrl();
  const publicUrl = `${base}/m/${code}`;
  const scorerUrl = `${base}/m/${code}/score`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${teamA} vs ${teamB}: follow the live score ${publicUrl}`)}`;

  return (
    <div className="grid gap-5">
      <div className="frame p-5 text-center">
        <span className="kicker">Match created</span>
        <h2 className="mt-3 font-serif text-3xl">
          {teamA} <span className="text-faint">vs</span> {teamB}
        </h2>
        <p className="mt-1 font-mono text-xs uppercase tracking-[0.14em] text-faint">Code {code}</p>
        {tossPending ? <p className="mt-2 text-sm text-amber">Toss to come. The scorer records it before the first ball.</p> : null}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <QrCard title="Live score" note="Anyone who scans this follows the match live. No login." url={publicUrl}>
          <div className="grid w-full gap-2 sm:grid-cols-2">
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-transparent bg-[var(--btn-bg)] px-4 py-2 text-[0.95rem] font-semibold text-[var(--btn-fg)]"
            >
              Share on WhatsApp
            </a>
            <CopyButton text={publicUrl} label="Copy link" />
          </div>
        </QrCard>

        <QrCard title="Scorer" note="Only the person scoring scans this, then enters the PIN." url={scorerUrl}>
          <div className="w-full rounded-md border border-dashed border-amber/60 bg-input p-3">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-amber">Scorer PIN, shown once</p>
            <p className="mt-1 font-mono text-4xl font-semibold tracking-[0.3em] text-foreground">{pin}</p>
          </div>
          <CopyButton text={scorerUrl} label="Copy scorer link" />
        </QrCard>
      </div>

      <p className="text-center text-sm text-muted">
        Write the PIN down now. It is stored scrambled and can&apos;t be shown again.
      </p>
      {onAnother ? (
        <Button type="button" onClick={onAnother}>
          Create another match
        </Button>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          href={`/m/${code}`}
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
    </div>
  );
}
