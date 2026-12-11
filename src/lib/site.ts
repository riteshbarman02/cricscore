export const siteName = "Cricket Champs";
export const siteTagline = "Live cricket scores, weekly teams and player stats.";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/matches", label: "Matches" },
  { href: "/leaderboards", label: "Stats" },
  { href: "/players", label: "Players" },
  { href: "/this-week", label: "This week" },
] as const;
