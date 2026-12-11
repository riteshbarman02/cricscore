import Link from "next/link";
import { Suspense } from "react";
import { siteName } from "@/lib/site";
import { SiteNav } from "./site-nav";

function BrandMark() {
  return (
    <span
      aria-hidden
      className="grid size-[34px] flex-none place-items-center rounded-[6px] border border-dashed border-border-strong font-mono text-[11px] font-semibold tracking-wider text-accent"
    >
      TC
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="relative mx-auto flex h-16 w-[min(1180px,100%-2rem)] items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5 font-semibold">
          <BrandMark />
          <span className="leading-none">{siteName}</span>
        </Link>
        <Suspense fallback={null}>
          <SiteNav />
        </Suspense>
      </div>
    </header>
  );
}
