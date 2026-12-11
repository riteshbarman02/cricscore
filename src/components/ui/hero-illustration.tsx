// Deterministic "crowd" lights in the stands, so the picture is the same on every render.
const crowd = Array.from({ length: 150 }, (_, i) => ({
  x: ((i * 61 + 23) % 1180) + 10,
  y: 222 + ((i * 47) % 40),
  r: i % 5 === 0 ? 2 : 1.4,
  warm: i % 3 !== 0,
}));

function Floodlight({ x, scale = 1 }: { x: number; scale?: number }) {
  const w = 64 * scale;
  return (
    <g>
      <circle cx={x} cy="116" r={70 * scale} fill="url(#hero-glow)" />
      <rect x={x - 4 * scale} y="136" width={8 * scale} height="120" fill="#082815" />
      <rect x={x - w / 2} y="98" width={w} height={34 * scale} rx="6" fill="#0c3a22" stroke="#2c8a4e" strokeWidth="1.6" />
      {[0, 1, 2, 3].map((col) =>
        [0, 1].map((row) => <circle key={`${col}-${row}`} cx={x - 24 * scale + col * 16 * scale} cy={108 + row * 14 * scale} r={4.6 * scale} fill="#fffbe6" />),
      )}
    </g>
  );
}

/**
 * A night cricket ground drawn as flat shapes: floodlights and stands in the distance, a mown outfield, a
 * pitch with stumps, and a ball in flight. It is the backdrop for the home screen's "Match centre". The main
 * parts sit in the upper-middle of the picture, which is the part that shows behind the page title.
 */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden>
      <defs>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#12562f" />
          <stop offset="0.5" stopColor="#0b3320" />
          <stop offset="1" stopColor="#071a10" />
        </linearGradient>
        <linearGradient id="hero-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eaffec" stopOpacity="0.5" />
          <stop offset="1" stopColor="#eaffec" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="hero-glow">
          <stop offset="0" stopColor="#fffbe6" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fffbe6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hero-ball" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#e3f9b8" />
          <stop offset="1" stopColor="#4caf50" />
        </radialGradient>
      </defs>

      <rect width="1200" height="440" fill="url(#hero-sky)" />

      {/* beams of light from the floodlights, falling onto the ground */}
      <polygon points="410,118 250,300 560,300" fill="url(#hero-beam)" />
      <polygon points="790,118 640,300 950,300" fill="url(#hero-beam)" />
      <polygon points="120,118 20,300 250,300" fill="url(#hero-beam)" opacity="0.6" />
      <polygon points="1080,118 960,300 1180,300" fill="url(#hero-beam)" opacity="0.6" />

      {/* the stands */}
      <path d="M0 292 C200 246 400 232 600 230 C800 232 1000 246 1200 292 L1200 330 L0 330 Z" fill="#0a2916" />
      <path d="M0 292 C200 246 400 232 600 230 C800 232 1000 246 1200 292" fill="none" stroke="#3aa862" strokeOpacity="0.7" strokeWidth="2.5" />
      {crowd.map((dot, i) => (
        <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} fill={dot.warm ? "#ffe9a8" : "#e8fff0"} opacity="0.7" />
      ))}

      <Floodlight x={410} />
      <Floodlight x={790} />
      <Floodlight x={120} scale={0.8} />
      <Floodlight x={1080} scale={0.8} />

      {/* the outfield, with mowing stripes that widen toward the viewer */}
      <rect y="298" width="1200" height="142" fill="#13682f" />
      <rect y="316" width="1200" height="22" fill="#0f5628" />
      <rect y="362" width="1200" height="36" fill="#0f5628" />
      <rect y="298" width="1200" height="3" fill="#4fcf7e" opacity="0.55" />

      {/* the pitch */}
      <polygon points="566,298 634,298 724,440 476,440" fill="#d9bd7e" opacity="0.7" />
      <line x1="553" y1="330" x2="647" y2="330" stroke="#fff" strokeOpacity="0.75" strokeWidth="2" />
      <line x1="524" y1="376" x2="676" y2="376" stroke="#fff" strokeOpacity="0.65" strokeWidth="2.5" />

      {/* stumps at the far end */}
      <rect x="594" y="276" width="3.6" height="24" rx="1.6" fill="#f4efe6" />
      <rect x="601.2" y="276" width="3.6" height="24" rx="1.6" fill="#f4efe6" />
      <rect x="608.4" y="276" width="3.6" height="24" rx="1.6" fill="#f4efe6" />
      <rect x="595" y="272.5" width="8.5" height="2.6" rx="1" fill="#f6b04a" />
      <rect x="603.8" y="272.5" width="8.5" height="2.6" rx="1" fill="#f6b04a" />

      {/* stumps at the near end */}
      <rect x="573" y="388" width="9" height="46" rx="4" fill="#f4efe6" />
      <rect x="595.5" y="388" width="9" height="46" rx="4" fill="#f4efe6" />
      <rect x="618" y="388" width="9" height="46" rx="4" fill="#f4efe6" />
      <rect x="575" y="381" width="20" height="5.5" rx="2.5" fill="#f6b04a" />
      <rect x="605" y="381" width="20" height="5.5" rx="2.5" fill="#f6b04a" />

      {/* the ball in flight, with its path */}
      <path d="M330 268 C450 120 620 60 740 160" fill="none" stroke="#eaffec" strokeOpacity="0.55" strokeWidth="2.4" strokeDasharray="3 10" strokeLinecap="round" />
      <circle cx="740" cy="160" r="22" fill="#eaffec" opacity="0.18" />
      <circle cx="740" cy="160" r="15" fill="url(#hero-ball)" stroke="#0a2e19" strokeWidth="1.8" />
      <path d="M731 151 C736.5 157.5 736.5 162.5 731 169" fill="none" stroke="#f4efe6" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M749 151 C743.5 157.5 743.5 162.5 749 169" fill="none" stroke="#f4efe6" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
