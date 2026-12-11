import { describe, expect, it } from "vitest";
import { createLimiter } from "./rate-limit";

describe("createLimiter", () => {
  it("blocks after the limit and reports when to retry", () => {
    const limiter = createLimiter(3, 60_000);
    expect(limiter.check("ip", 0).ok).toBe(true);
    expect(limiter.check("ip", 1000).ok).toBe(true);
    expect(limiter.check("ip", 2000).ok).toBe(true);
    const blocked = limiter.check("ip", 3000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(57);
  });

  it("allows again once the window has passed, and keys are independent", () => {
    const limiter = createLimiter(1, 1000);
    expect(limiter.check("a", 0).ok).toBe(true);
    expect(limiter.check("a", 500).ok).toBe(false);
    expect(limiter.check("b", 500).ok).toBe(true);
    expect(limiter.check("a", 1500).ok).toBe(true);
  });

  it("reset clears a key", () => {
    const limiter = createLimiter(1, 60_000);
    limiter.check("a", 0);
    limiter.reset("a");
    expect(limiter.check("a", 1).ok).toBe(true);
  });
});
