import { describe, expect, it } from "vitest";
import { generateMatchCode, generatePin, isMatchCode } from "./match-code";

describe("match codes", () => {
  it("makes 8 characters from the unambiguous alphabet", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateMatchCode();
      expect(code).toHaveLength(8);
      expect(isMatchCode(code)).toBe(true);
      expect(code).not.toMatch(/[01OIL]/);
    }
  });

  it("is different each time", () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateMatchCode()));
    expect(codes.size).toBe(50);
  });

  it("rejects malformed codes", () => {
    expect(isMatchCode("short")).toBe(false);
    expect(isMatchCode("abcdefgh")).toBe(false);
    expect(isMatchCode("K7M2QX9A!")).toBe(false);
    expect(isMatchCode("K7M2QX9A")).toBe(true);
  });
});

describe("scorer PIN", () => {
  it("is always 4 digits, zero padded", () => {
    expect(generatePin(() => 42)).toBe("0042");
    expect(generatePin(() => 9999)).toBe("9999");
    for (let i = 0; i < 200; i++) expect(generatePin()).toMatch(/^\d{4}$/);
  });
});
