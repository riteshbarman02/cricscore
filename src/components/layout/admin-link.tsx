import Link from "next/link";
import { logout } from "@/app/admin/login/actions";
import { isAdmin } from "@/lib/admin-auth";

export async function AdminLink() {
  if (await isAdmin()) {
    return (
      <form action={logout} className="inline">
        <button type="submit" className="min-h-11 uppercase tracking-[0.12em] hover:text-foreground">
          Log out
        </button>
      </form>
    );
  }
  return (
    <Link href="/admin/login" className="inline-flex min-h-11 items-center hover:text-foreground">
      Admin
    </Link>
  );
}
