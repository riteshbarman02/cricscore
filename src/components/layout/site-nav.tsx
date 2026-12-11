"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks } from "@/lib/site";

export const isActivePath = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/** The links across the top of the header on wider screens. Phones use the tab bar instead. */
export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
      {navLinks.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActivePath(pathname, link.href) ? "page" : undefined}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
            isActivePath(pathname, link.href) ? "bg-white/15 text-foreground" : "text-muted hover:text-foreground"
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
