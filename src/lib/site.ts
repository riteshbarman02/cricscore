export const siteName = "Turf Cricket Scorer";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/players", label: "Players" },
  { href: "/this-week", label: "This week" },
  { href: "/matches", label: "Matches" },
  { href: "/leaderboards", label: "Leaderboards" },
] as const;
