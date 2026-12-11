import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./admin-password";

describe("admin password hashing", () => {
  it("accepts the right password and rejects others", () => {
    const stored = hashPassword("correct horse");
    expect(verifyPassword("correct horse", stored)).toBe(true);
    expect(verifyPassword("wrong", stored)).toBe(false);
  });

  it("salts every hash and never contains the password or a dollar sign", () => {
    const a = hashPassword("same");
    const b = hashPassword("same");
    expect(a).not.toBe(b);
    expect(a).not.toContain("same");
    expect(a).not.toContain("$");
  });

  it("rejects missing or malformed stored values", () => {
    expect(verifyPassword("x", undefined)).toBe(false);
    expect(verifyPassword("x", "")).toBe(false);
    expect(verifyPassword("x", "scrypt:zz")).toBe(false);
  });
});
