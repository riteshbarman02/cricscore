// Chart colours come from the team colour, with lightness clamped into the dark-mode band the
// dataviz method requires (OKLCH L 0.48 to 0.67). Hue is kept, so a cyan team stays cyan.

export const CHART_BAND = { min: 0.48, max: 0.67 } as const;

// Aim a little inside the band: rounding to 8-bit hex and fitting the colour on screen can move L by about 0.005.
const TARGET = { min: 0.5, max: 0.655 } as const;

type Oklch = { L: number; C: number; h: number };

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

export function hexToOklch(hex: string): Oklch {
  const n = parseInt(hex.slice(1), 16);
  const r = toLinear(((n >> 16) & 255) / 255);
  const g = toLinear(((n >> 8) & 255) / 255);
  const b = toLinear((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(a, bb), h: Math.atan2(bb, a) };
}

/** Returns the linear sRGB triple, or null when the colour is outside the displayable range. */
function oklchToLinear({ L, C, h }: Oklch): [number, number, number] | null {
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb: [number, number, number] = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return rgb.every((c) => c >= -0.0005 && c <= 1.0005) ? rgb : null;
}

export function oklchToHex(color: Oklch): string {
  // Lowering lightness can push a vivid colour outside the screen's range: ease the chroma off until it fits.
  let current = { ...color };
  let rgb = oklchToLinear(current);
  for (let i = 0; i < 60 && !rgb; i++) {
    current = { ...current, C: current.C * 0.96 };
    rgb = oklchToLinear(current);
  }
  const [r, g, b] = (rgb ?? [0, 0, 0]).map((c) => Math.round(Math.min(1, Math.max(0, toSrgb(Math.min(1, Math.max(0, c))))) * 255));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** The colour a team uses in a chart. Anything unreadable falls back to the theme's cyan. */
export function chartColor(teamColor: string): string {
  const source = isHex(teamColor) ? teamColor : "#2fb8f0";
  const { L, C, h } = hexToOklch(source);
  if (L >= CHART_BAND.min && L <= CHART_BAND.max) return source.toLowerCase();
  return oklchToHex({ L: Math.min(TARGET.max, Math.max(TARGET.min, L)), C, h });
}
