"use client";

import { useCallback, useEffect, useState } from "react";
import { api, WS_URL } from "./api";

export type MatchView = any;

/** Live match: WebSocket push with 5s polling fallback and back-off reconnect. */
export function useMatch(id: string | null) {
  const [match, setMatch] = useState<MatchView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    try {
      setMatch(await api(`/matches/${id}`));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let ws: WebSocket | null = null;
    let poll: ReturnType<typeof setInterval> | null = null;
    let ping: ReturnType<typeof setInterval> | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retry = 0;
    let closed = false;

    const stopPoll = () => {
      if (poll) clearInterval(poll);
      poll = null;
    };
    const startPoll = () => {
      if (!poll) poll = setInterval(reload, 5000);
    };

    const connect = () => {
      if (closed) return;
      try {
        ws = new WebSocket(`${WS_URL}/ws/matches/${id}`);
      } catch {
        startPoll();
        return;
      }
      ws.onopen = () => {
        retry = 0;
        setConnected(true);
        stopPoll();
        ping = setInterval(() => ws?.readyState === 1 && ws.send("ping"), 25000);
      };
      ws.onmessage = (e) => {
        try {
          setMatch((prev: MatchView) => ({ ...(prev ?? {}), ...JSON.parse(e.data) }));
          setError(null);
        } catch {
          /* ignore malformed frame */
        }
      };
      ws.onclose = () => {
        setConnected(false);
        if (ping) clearInterval(ping);
        if (closed) return;
        startPoll();
        retryTimer = setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++));
      };
    };

    reload();
    connect();
    return () => {
      closed = true;
      stopPoll();
      if (ping) clearInterval(ping);
      if (retryTimer) clearTimeout(retryTimer);
      ws?.close();
    };
  }, [id, reload]);

  return { match, setMatch, error, connected, reload };
}
