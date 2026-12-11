import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { siteName } from "@/lib/site";
import { HeaderAction } from "./header-action";
import { SiteNav } from "./site-nav";

/** A floating glass bar: the logo and wordmark on the left, an icon button on the right. */
export function SiteHeader() {
  return (
    <header className="sticky top-3 z-50 mx-auto mt-3 w-[min(1180px,100%-1.5rem)]">
      <div className="glass-bar flex h-16 items-center justify-between gap-3 rounded-[24px] pl-3 pr-2.5">
        <Link href="/" className="inline-flex items-center gap-2.5" aria-label={`${siteName} home`}>
          <BrandMark size={40} />
          <span className="text-[1.3rem] font-extrabold leading-none tracking-tight">{siteName}</span>
        </Link>
        <Suspense fallback={null}>
          <SiteNav />
        </Suspense>
        <Suspense fallback={<span className="size-11" />}>
          <HeaderAction />
        </Suspense>
      </div>
    </header>
  );
}
