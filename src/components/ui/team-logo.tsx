"use client";

import { useState } from "react";

type Side = "A" | "B";

/** The badge shown for a team with no uploaded picture: a shield in the team's colour with its letter. */
export function TeamLogoPlaceholder({ side, color, className }: { side: Side; color?: string; className?: string }) {
  const base = color ?? (side === "A" ? "#2fb8f0" : "#f6b04a");
  const id = `tl-${side}`;
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={base} stopOpacity="0.95" />
          <stop offset="1" stopColor={base} stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="#0f2b1b" />
      <path d="M50 10 L84 22 V50 C84 70 69 84 50 92 C31 84 16 70 16 50 V22 Z" fill={`url(#${id})`} stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2.5" />
      <path d="M50 10 L84 22 V36 C70 40 58 30 50 18 C42 30 30 40 16 36 V22 Z" fill="#ffffff" fillOpacity="0.16" />
      <text x="50" y="68" textAnchor="middle" fontFamily="Georgia, serif" fontSize="40" fontWeight="700" fill="#04180d">
        {side}
      </text>
    </svg>
  );
}

type TeamLogoProps = {
  side: Side;
  name: string;
  src?: string | null;
  color?: string;
  size?: number;
  className?: string;
};

/** A team's picture: the uploaded one if there is one, else the Team A or Team B badge. */
export function TeamLogo({ side, name, src, color, size = 40, className = "" }: TeamLogoProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const showPhoto = Boolean(src) && failed !== src;

  return (
    <span
      className={`relative inline-block flex-none overflow-hidden rounded-[28%] bg-white/10 ring-1 ring-white/25 ${className}`}
      style={{ width: size, height: size }}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote picture from storage, already shrunk before upload
        <img src={src as string} alt={name} loading="lazy" onError={() => setFailed(src ?? null)} className="size-full object-cover" />
      ) : (
        <TeamLogoPlaceholder side={side} color={color} className="size-full" />
      )}
    </span>
  );
}
