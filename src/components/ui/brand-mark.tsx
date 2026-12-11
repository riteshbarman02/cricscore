type BrandMarkProps = {
  size?: number;
  /** Draw the rounded navy tile behind the stumps. Turn it off to sit the mark on glass. */
  tile?: boolean;
  /** Corner radius of the tile, out of 100. Use 0 for the full-bleed square that app icons need. */
  radius?: number;
  className?: string;
};

/**
 * The Cricket Champs logo: three stumps with two bails, and a ball that has just come in
 * from the right. It is plain SVG with no hooks, so the same drawing is used in the page,
 * the favicon, the app icons and the share cards. Keep `public`-facing copies
 * (src/app/icon.svg) in step with this file.
 */
export function BrandMark({ size = 40, tile = true, radius = 24, className }: BrandMarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden>
      <defs>
        <linearGradient id="cc-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f6a3a" />
          <stop offset="1" stopColor="#0b2a17" />
        </linearGradient>
        <linearGradient id="cc-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cc-ball" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a5d6a7" />
          <stop offset="1" stopColor="#43a047" />
        </linearGradient>
      </defs>
      {tile ? (
        <>
          <rect width="100" height="100" rx={radius} fill="url(#cc-tile)" />
          <rect width="100" height="100" rx={radius} fill="url(#cc-gloss)" />
        </>
      ) : null}
      {/* stumps */}
      <rect x="27" y="27" width="12" height="50" rx="6" fill="#f4efe6" />
      <rect x="44" y="27" width="12" height="50" rx="6" fill="#f4efe6" />
      <rect x="61" y="27" width="12" height="50" rx="6" fill="#f4efe6" />
      {/* bails */}
      <rect x="31" y="20" width="17" height="5.5" rx="2.75" fill="#f6b04a" />
      <rect x="52" y="20" width="17" height="5.5" rx="2.75" fill="#f6b04a" />
      {/* ball, with a ring in the tile colour so it cuts cleanly in front of the stumps */}
      <circle cx="68" cy="68" r="18" fill="url(#cc-ball)" stroke="#0b2a17" strokeWidth="5" />
      <path d="M56.5 56.5 C63 62.5 63 73.5 56.5 79.5" fill="none" stroke="#f4efe6" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M79.5 56.5 C73 62.5 73 73.5 79.5 79.5" fill="none" stroke="#f4efe6" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
