"use client";

import { useEffect, useRef } from "react";
import type { LiveEvent, LiveEventKind } from "@/lib/scoring/live-events";

/** Full-screen moments block the view until tapped (or timed out). Small ones are non-blocking toasts. */
const TOASTS: LiveEventKind[] = ["wide", "no_ball", "over"];

const DURATION: Record<LiveEventKind, number> = {
  four: 1800,
  six: 2200,
  wicket: 2400,
  fifty: 2400,
  hundred: 3000,
  wide: 1500,
  no_ball: 1600,
  over: 2400,
  innings: 3200,
  result: 6500,
};

const CONFETTI: LiveEventKind[] = ["six", "hundred", "result"];

/** Short synthesised blips for the optional sound. */
function beep(kind: LiveEventKind) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const notes: Record<string, number[]> = {
      four: [660, 880],
      six: [523, 659, 784, 1047],
      wicket: [220, 165],
      fifty: [784, 988],
      hundred: [784, 988, 1175],
      result: [523, 659, 784],
    };
    (notes[kind] ?? [440]).forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = kind === "wicket" ? "sawtooth" : "triangle";
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.14 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.25);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch {
    // no audio available: carry on silently
  }
}

async function burst(strong: boolean) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { default: confetti } = await import("canvas-confetti");
  const colors = ["#4caf50", "#f4efe6", "#f6b04a", "#a5d6a7"];
  confetti({ particleCount: strong ? 160 : 90, spread: 80, origin: { y: 0.62 }, colors });
  if (strong) setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0 }, colors }), 250);
  if (strong) setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1 }, colors }), 250);
}

function Stumps() {
  const stump = [
    { dx: "-26px", rot: "-35deg" },
    { dx: "4px", rot: "12deg" },
    { dx: "30px", rot: "40deg" },
  ];
  return (
    <svg viewBox="0 0 120 120" className="mx-auto h-28 w-28" aria-hidden>
      {stump.map((s, i) => (
        <rect
          key={i}
          x={30 + i * 24}
          y={20}
          width={8}
          height={84}
          rx={3}
          fill="#f4efe6"
          className="tcs-fall"
          style={{ ["--dx" as string]: s.dx, ["--rot" as string]: s.rot, transformOrigin: "center bottom", transformBox: "fill-box" }}
        />
      ))}
      {[0, 1].map((i) => (
        <rect
          key={i}
          x={32 + i * 24}
          y={14}
          width={22}
          height={5}
          rx={2}
          fill="#f6b04a"
          className="tcs-bail"
          style={{ ["--dx" as string]: i ? "46px" : "-40px", ["--rot" as string]: i ? "70deg" : "-80deg", transformBox: "fill-box" }}
        />
      ))}
    </svg>
  );
}

function Toast({ event }: { event: LiveEvent }) {
  const over = event.kind === "over";
  return (
    <div
      className={`${over ? "tcs-slide-up bottom-28 md:bottom-6" : "tcs-slide-down top-24"} pointer-events-none fixed left-1/2 z-[70] w-[min(92vw,22rem)] rounded-md border bg-solid px-4 py-3 text-center shadow-2xl ${
        over ? "border-border-strong" : "border-amber"
      }`}
      role="status"
    >
      <p className={`font-mono text-sm font-semibold uppercase tracking-[0.16em] ${over ? "text-accent" : "text-amber"}`}>{event.title}</p>
      {event.subtitle ? <p className="mt-0.5 text-sm text-muted">{event.subtitle}</p> : null}
    </div>
  );
}

function Moment({ event }: { event: LiveEvent }) {
  const { kind } = event;
  const color =
    kind === "wicket" ? "var(--red)" : kind === "six" ? "var(--green)" : kind === "fifty" || kind === "hundred" ? "var(--amber)" : "var(--cyan)";

  return (
    <div className="relative grid max-w-full justify-items-center gap-3 px-6 text-center">
      {kind === "wicket" ? <Stumps /> : null}
      {kind === "four" ? (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-24 -translate-y-1/2 overflow-hidden">
          <div className="tcs-streak h-full w-full bg-gradient-to-r from-transparent via-accent/50 to-transparent" />
        </div>
      ) : null}
      {kind === "fifty" || kind === "hundred" ? <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber">Milestone</p> : null}
      {kind === "innings" || kind === "result" ? <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">{kind === "result" ? "Match complete" : "Innings break"}</p> : null}

      <p
        className={`tcs-pop tcs-glow font-serif leading-none ${kind === "wicket" ? "tcs-shake" : ""} ${
          kind === "result" || kind === "innings" ? "text-balance text-[clamp(2rem,9vw,3.4rem)]" : "text-[clamp(4rem,22vw,8rem)]"
        }`}
        style={{ color, ["--glow" as string]: color }}
      >
        {event.title}
      </p>
      {event.subtitle ? <p className="max-w-[26ch] text-lg text-foreground">{event.subtitle}</p> : null}
      <p className="mt-2 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-faint">Tap to continue</p>
    </div>
  );
}

type AnimationLayerProps = {
  /** The queue; the first item is the one playing. */
  queue: LiveEvent[];
  onDone: () => void;
  sound: boolean;
};

export function AnimationLayer({ queue, onDone, sound }: AnimationLayerProps) {
  const current = queue[0];
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  const id = current?.id;
  const kind = current?.kind;
  useEffect(() => {
    if (!id || !kind) return;
    if (CONFETTI.includes(kind)) burst(kind !== "six");
    if (sound && !TOASTS.includes(kind)) beep(kind);
    const timer = setTimeout(() => done.current(), DURATION[kind]);
    return () => clearTimeout(timer);
  }, [id, kind, sound]);

  if (!current) return null;
  if (TOASTS.includes(current.kind)) return <Toast key={current.id} event={current} />;

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center" role="status" aria-live="assertive">
      {current.kind === "wicket" ? (
        <div className="tcs-vignette pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(229,72,77,0.55)_100%)]" />
      ) : null}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={onDone}
        className="absolute inset-0 bg-[#030f08]/80 backdrop-blur-[2px]"
      />
      <div className="pointer-events-none relative">
        <Moment key={current.id} event={current} />
      </div>
    </div>
  );
}
