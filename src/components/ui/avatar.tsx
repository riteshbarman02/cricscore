"use client";

import { useState } from "react";

/** The picture shown for a player with no photo: a capped batter's head and shoulders. */
export function AvatarPlaceholder({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden>
      <defs>
        <linearGradient id="av-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2f7d4a" />
          <stop offset="1" stopColor="#0f3a22" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#av-bg)" />
      <path d="M12 104 C12 76 30 67 50 67 C70 67 88 76 88 104 Z" fill="#dfe9f7" fillOpacity="0.9" />
      <circle cx="50" cy="45" r="17" fill="#eef3fb" />
      <path d="M32 42 C32 27 40 20 50 20 C60 20 68 27 68 42 Z" fill="#f6b04a" />
      <path d="M52 41 H79 C79 46 70 48 56 46 Z" fill="#d98c24" />
    </svg>
  );
}

type AvatarProps = {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
};

/** A round player picture. Falls back to the placeholder if there is no photo or it fails to load. */
export function Avatar({ src, name, size = 40, className = "" }: AvatarProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const showPhoto = Boolean(src) && failed !== src;

  return (
    <span
      className={`relative inline-block flex-none overflow-hidden rounded-full bg-white/10 ring-1 ring-white/25 ${className}`}
      style={{ width: size, height: size }}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote photo from storage, already shrunk before upload
        <img src={src as string} alt={name} loading="lazy" onError={() => setFailed(src ?? null)} className="size-full object-cover" />
      ) : (
        <AvatarPlaceholder className="size-full" />
      )}
    </span>
  );
}
