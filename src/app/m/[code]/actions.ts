"use server";

import type { LiveSnapshot } from "@/lib/live-types";
import { loadLiveSnapshot } from "@/lib/live";
import { isMatchCode } from "@/lib/match-code";

/** Public read used by the live page to refresh itself when a ball is scored (or on a timer as a fallback). */
export async function getLiveSnapshot(code: string): Promise<LiveSnapshot | null> {
  if (!isMatchCode(code)) return null;
  return loadLiveSnapshot(code);
}
