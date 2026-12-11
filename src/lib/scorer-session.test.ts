import { describe, expect, it } from "vitest";
import { SCORER_MAX_AGE_SECONDS, readScorerToken, scorerCookieName, signScorerToken } from "./scorer-session";

const secret = "s3cret";

describe("scorer token", () => {
  it("round-trips the session id for the right match", () => {
    const token = signScorerToken("ABC23456", "session-1", secret);
    expect(readScorerToken(token, "ABC23456", secret)).toBe("session-1");
  });

  it("is not valid for a different match code", () => {
    const token = signScorerToken("ABC23456", "session-1", secret);
    expect(readScorerToken(token, "ZZZ23456", secret)).toBeNull();
  });

  it("rejects another secret, a tampered session id, and an expired token", () => {
    const issued = Date.now();
    const token = signScorerToken("ABC23456", "session-1", secret, issued);
    expect(readScorerToken(token, "ABC23456", "other")).toBeNull();
    const [, expires, signature] = token.split(".");
    expect(readScorerToken(`session-2.${expires}.${signature}`, "ABC23456", secret)).toBeNull();
    expect(readScorerToken(token, "ABC23456", secret, issued + (SCORER_MAX_AGE_SECONDS + 5) * 1000)).toBeNull();
  });

  it("rejects missing or malformed values", () => {
    expect(readScorerToken(undefined, "ABC23456", secret)).toBeNull();
    expect(readScorerToken("a.b", "ABC23456", secret)).toBeNull();
    expect(readScorerToken("a.b.c", "ABC23456", undefined)).toBeNull();
  });

  it("names the cookie per match so several matches do not clash", () => {
    expect(scorerCookieName("ABC23456")).toBe("tcs_sc_ABC23456");
  });
});
