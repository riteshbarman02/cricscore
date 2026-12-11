import { Suspense } from "react";
import { AdminLink } from "./admin-link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-6 text-center text-sm text-muted">
      <Suspense fallback={<span>Admin</span>}>
        <AdminLink />
      </Suspense>
    </footer>
  );
}
