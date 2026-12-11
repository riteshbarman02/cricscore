"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, HomeIcon, MatchesIcon, TrophyIcon, UsersIcon } from "@/components/ui/icons";
import { isActivePath } from "./site-nav";

const tabs = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/matches", label: "Matches", Icon: MatchesIcon },
  { href: "/leaderboards", label: "Stats", Icon: TrophyIcon },
  { href: "/players", label: "Players", Icon: UsersIcon },
  { href: "/this-week", label: "Week", Icon: CalendarIcon },
] as const;

/** The iOS-style glass tab bar floating at the bottom of the screen on phones. */
export function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Tabs"
      className="glass-bar fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-stretch justify-between rounded-[26px] p-1.5 md:hidden"
    >
      {tabs.map(({ href, label, Icon }) => {
        const active = isActivePath(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] text-[0.68rem] font-semibold transition ${
              active ? "bg-white/16 text-accent" : "text-muted"
            }`}
          >
            <Icon width={22} height={22} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
