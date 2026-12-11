import Link from "next/link";
import { GearIcon, PersonIcon } from "@/components/ui/icons";
import { isAdmin } from "@/lib/admin-auth";

/** The round icon button at the right of the header: admin settings when logged in, the login otherwise. */
export async function HeaderAction() {
  const admin = await isAdmin();
  return (
    <Link
      href={admin ? "/admin/settings" : "/admin/login"}
      aria-label={admin ? "Admin settings" : "Admin login"}
      className="grid size-11 place-items-center rounded-full border border-white/20 bg-white/10 text-foreground transition hover:bg-white/18"
    >
      {admin ? <GearIcon /> : <PersonIcon />}
    </Link>
  );
}
