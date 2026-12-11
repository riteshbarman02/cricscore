"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { navLinks } from "@/lib/site";

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Close the menu whenever the page changes (adjust state while rendering, not in an effect).
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="grid size-11 place-items-center rounded-md border border-border-strong text-lg md:hidden"
      >
        {open ? "✕" : "☰"}
      </button>

      <nav
        className={`${
          open ? "flex" : "hidden"
        } absolute left-[-1rem] right-[-1rem] top-16 flex-col gap-1 border-b border-border bg-solid px-4 pb-5 pt-3 md:static md:flex md:flex-row md:items-center md:gap-1 md:border-0 md:bg-transparent md:p-0`}
      >
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive(link.href) ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-md px-3 text-[0.95rem] transition-colors md:min-h-0 md:py-1.5 md:text-[0.92rem] ${
              isActive(link.href)
                ? "border border-accent/45 text-accent"
                : "border border-transparent text-muted hover:text-foreground"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
