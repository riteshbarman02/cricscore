import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "tcs_admin";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("hex");

/** Cookie value: "admin.<expiry seconds>.<signature>". The signature stops anyone forging it. */
export function signSession(secret: string, nowMs = Date.now()): string {
  if (!secret) throw new Error("SESSION_SECRET is not set");
  const expires = Math.floor(nowMs / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = `admin.${expires}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function verifySession(token: string | undefined, secret: string | undefined, nowMs = Date.now()): boolean {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "admin") return false;
  const [role, expires, signature] = parts;
  const expected = Buffer.from(sign(`${role}.${expires}`, secret), "hex");
  const given = Buffer.from(signature, "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  return Number(expires) > Math.floor(nowMs / 1000);
}
