import { describe, expect, it } from "vitest";
import { SESSION_MAX_AGE_SECONDS, signSession, verifySession } from "./session";

const secret = "test-secret";

describe("admin session cookie", () => {
  it("accepts a fresh signed cookie", () => {
    expect(verifySession(signSession(secret), secret)).toBe(true);
  });

  it("rejects a cookie signed with another secret", () => {
    expect(verifySession(signSession("other"), secret)).toBe(false);
  });

  it("rejects a tampered expiry", () => {
    const [role, , sig] = signSession(secret).split(".");
    const forged = `${role}.${Math.floor(Date.now() / 1000) + 99999999}.${sig}`;
    expect(verifySession(forged, secret)).toBe(false);
  });

  it("rejects an expired cookie", () => {
    const issued = Date.now();
    const token = signSession(secret, issued);
    expect(verifySession(token, secret, issued + (SESSION_MAX_AGE_SECONDS + 5) * 1000)).toBe(false);
  });

  it("rejects missing or malformed values", () => {
    expect(verifySession(undefined, secret)).toBe(false);
    expect(verifySession("", secret)).toBe(false);
    expect(verifySession("admin.1.zz", secret)).toBe(false);
    expect(verifySession(signSession(secret), undefined)).toBe(false);
  });
});
