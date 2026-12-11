"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { LiveSnapshot } from "@/lib/live-types";
import { deriveView, diffEvents } from "@/lib/live-view";
import type { LiveEvent } from "@/lib/scoring/live-events";
import { AnimationLayer } from "./animation-layer";
import { CommentaryTab } from "./commentary-tab";
import { GraphsTab } from "./graphs-tab";
import { LiveTab } from "./live-tab";
import { ScorecardTab } from "./scorecard-tab";
import { TeamsTab } from "./teams-tab";
import { useLiveSnapshot } from "./use-live-snapshot";

const TABS = [
  { id: "live", label: "Live" },
  { id: "scorecard", label: "Scorecard" },
  { id: "commentary", label: "Commentary" },
  { id: "graphs", label: "Graphs" },
  { id: "teams", label: "Teams" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function UpdatedAgo({ since }: { since: number | null }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  if (since === null || now === null) return <span>Connecting...</span>;
  const seconds = Math.max(0, Math.round((now - since) / 1000));
  return <span>Updated {seconds < 2 ? "just now" : `${seconds}s ago`}</span>;
}

export function LiveView({ initial }: { initial: LiveSnapshot }) {
  // the cards on the home screen link here with ?tab=scorecard or ?tab=graphs
  const requested = useSearchParams().get("tab");
  const [tab, setTab] = useState<TabId>(TABS.some((item) => item.id === requested) ? (requested as TabId) : "live");
  const [queue, setQueue] = useState<LiveEvent[]>([]);
  const [sound, setSound] = useState(false);

  // Runs for every new snapshot. A hidden tab skips the animations, as the plan says.
  const onUpdate = useCallback((previous: LiveSnapshot, next: LiveSnapshot) => {
    if (document.visibilityState === "hidden") return;
    const events = diffEvents(previous, next);
    if (events.length > 0) setQueue((current) => [...current, ...events].slice(-6));
  }, []);

  const { snapshot, connected, updatedAt } = useLiveSnapshot(initial, onUpdate);
  const view = useMemo(() => deriveView(snapshot), [snapshot]);
  const done = useCallback(() => setQueue((current) => current.slice(1)), []);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <AnimationLayer queue={queue} onDone={done} sound={sound} />

      <div className="flex items-center justify-between gap-3 font-mono text-[0.7rem] uppercase tracking-[0.12em]">
        <span className={`inline-flex items-center gap-2 ${connected ? "text-success" : "text-amber"}`}>
          <span className={`size-2 rounded-full ${connected ? "animate-pulse bg-success" : "bg-amber"}`} />
          {connected ? "Live" : "Reconnecting"}
        </span>
        <span className="text-faint">
          <UpdatedAgo since={updatedAt} />
        </span>
        <button
          type="button"
          onClick={() => setSound((value) => !value)}
          aria-pressed={sound}
          className="min-h-9 rounded-md border border-border-strong px-2 text-muted hover:border-accent"
        >
          Sound {sound ? "on" : "off"}
        </button>
      </div>

      <div role="tablist" aria-label="Match views" className="glass-bar sticky top-[5.25rem] z-40 flex gap-1 overflow-x-auto rounded-2xl p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-10 flex-1 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition ${
              tab === item.id ? "bg-white/20 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]" : "text-muted hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "live" ? <LiveTab snapshot={snapshot} view={view} /> : null}
        {tab === "scorecard" ? <ScorecardTab view={view} /> : null}
        {tab === "commentary" ? <CommentaryTab view={view} /> : null}
        {tab === "graphs" ? <GraphsTab view={view} /> : null}
        {tab === "teams" ? <TeamsTab snapshot={snapshot} /> : null}
      </div>
    </div>
  );
}
