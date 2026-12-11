"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getLiveSnapshot } from "@/app/m/[code]/actions";
import type { LiveSnapshot } from "@/lib/live-types";
import { browserClient } from "@/lib/supabase/browser";

const TABLES = ["balls", "match_events", "innings", "matches"] as const;

/**
 * Keeps a match snapshot fresh. Supabase Realtime tells us "something changed", and we then re-read
 * the whole snapshot through the server, so undo, edits and missed messages all heal themselves.
 * If Realtime is down it polls every 5 seconds, and it also refreshes whenever the tab comes back.
 */
export function useLiveSnapshot(initial: LiveSnapshot, onUpdate: (previous: LiveSnapshot, next: LiveSnapshot) => void) {
  const code = initial.code;
  const [snapshot, setSnapshot] = useState(initial);
  const [connected, setConnected] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  const latest = useRef(initial);
  const inFlight = useRef(false);
  const dirty = useRef(false);
  const connectedRef = useRef(false);
  const onUpdateRef = useRef(onUpdate);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  });

  const refresh = useCallback(async () => {
    // one request at a time; a change that arrives meanwhile triggers exactly one more read
    if (inFlight.current) {
      dirty.current = true;
      return;
    }
    inFlight.current = true;
    try {
      do {
        dirty.current = false;
        const next = await getLiveSnapshot(code);
        if (next) {
          const previous = latest.current;
          if (JSON.stringify(previous) !== JSON.stringify(next)) {
            latest.current = next;
            onUpdateRef.current(previous, next);
            setSnapshot(next);
          }
          setUpdatedAt(Date.now());
        }
      } while (dirty.current);
    } catch {
      // network hiccup: the next poll or event tries again
    } finally {
      inFlight.current = false;
    }
  }, [code]);

  useEffect(() => {
    const supabase = browserClient();
    let debounce: ReturnType<typeof setTimeout> | null = null;
    const trigger = () => {
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(refresh, 120);
    };

    const channel = supabase?.channel(`live-${code}`);
    if (supabase && channel) {
      for (const table of TABLES) channel.on("postgres_changes", { event: "*", schema: "public", table }, trigger);
      channel.subscribe((status) => {
        const live = status === "SUBSCRIBED";
        connectedRef.current = live;
        setConnected(live);
        if (live) trigger(); // catch anything that happened before the socket opened
      });
    }

    // Poll every 5s while Realtime is down, and every 30s as a safety net while it is up.
    let tick = 0;
    const poll = setInterval(() => {
      tick += 1;
      if (!connectedRef.current || tick % 6 === 0) refresh();
    }, 5000);

    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      if (debounce) clearTimeout(debounce);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      if (supabase && channel) supabase.removeChannel(channel);
    };
  }, [code, refresh]);

  return { snapshot, connected, updatedAt };
}
