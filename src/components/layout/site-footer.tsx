import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-6 text-center text-sm text-muted">
      <Link href="/admin/login" className="hover:text-foreground">
        Admin
      </Link>
    </footer>
  );
}
