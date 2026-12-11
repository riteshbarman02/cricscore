import { createHmac, timingSafeEqual } from "node:crypto";

export const SCORER_MAX_AGE_SECONDS = 60 * 60 * 12;

export const scorerCookieName = (code: string) => `tcs_sc_${code}`;

const sign = (code: string, sessionId: string, expires: string, secret: string) =>
  createHmac("sha256", secret).update(`scorer:${code}:${sessionId}:${expires}`).digest("hex");

/**
 * Cookie value "<sessionId>.<expiry seconds>.<signature>". The signature ties it to one match code,
 * and the sessionId must also equal the lock stored for the match, so a newer login on another
 * device invalidates this one.
 */
export function signScorerToken(code: string, sessionId: string, secret: string, nowMs = Date.now()): string {
  if (!secret) throw new Error("SESSION_SECRET is not set");
  const expires = String(Math.floor(nowMs / 1000) + SCORER_MAX_AGE_SECONDS);
  return `${sessionId}.${expires}.${sign(code, sessionId, expires, secret)}`;
}

/** Returns the session id inside a valid, unexpired token for this match, else null. */
export function readScorerToken(
  token: string | undefined,
  code: string,
  secret: string | undefined,
  nowMs = Date.now(),
): string | null {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [sessionId, expires, signature] = parts;
  const expected = Buffer.from(sign(code, sessionId, expires, secret), "hex");
  const given = Buffer.from(signature, "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  if (!(Number(expires) > Math.floor(nowMs / 1000))) return null;
  return sessionId;
}
