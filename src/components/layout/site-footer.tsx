import { Suspense } from "react";
import { siteName } from "@/lib/site";
import { AdminLink } from "./admin-link";

export function SiteFooter() {
  return (
    <footer className="pb-28 md:pb-6">
      <div className="mx-auto flex w-[min(1180px,100%-2rem)] flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs font-medium uppercase tracking-[0.12em] text-faint">
        <span>{siteName}</span>
        <Suspense fallback={null}>
          <AdminLink />
        </Suspense>
      </div>
    </footer>
  );
}
