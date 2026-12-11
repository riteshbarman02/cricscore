import { Suspense } from "react";
import { siteName } from "@/lib/site";
import { AdminLink } from "./admin-link";

export function SiteFooter() {
  return (
    <footer className="border-t border-dashed border-border">
      <div className="mx-auto flex w-[min(1180px,100%-2rem)] flex-wrap items-center justify-between gap-3 py-6 font-mono text-xs uppercase tracking-[0.12em] text-faint">
        <span>{siteName}</span>
        <Suspense fallback={<span>Admin</span>}>
          <AdminLink />
        </Suspense>
      </div>
    </footer>
  );
}
