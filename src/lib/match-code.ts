import { randomInt } from "node:crypto";

// No 0/O or 1/I/L, so a code read off a screen or QR card is hard to mistype.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** 8-character public match code used in the QR link, for example "K7M2QX9A". */
export function generateMatchCode(pick: (max: number) => number = randomInt): string {
  let code = "";
  for (let i = 0; i < 8; i++) code += CODE_ALPHABET[pick(CODE_ALPHABET.length)];
  return code;
}

/** 4-digit scorer PIN, zero padded ("0042"). */
export function generatePin(pick: (max: number) => number = randomInt): string {
  return String(pick(10_000)).padStart(4, "0");
}

export const isMatchCode = (value: string) => /^[A-HJKMNP-Z2-9]{8}$/.test(value);
