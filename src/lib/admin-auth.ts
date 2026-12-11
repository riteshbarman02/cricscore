import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export async function isAdmin(): Promise<boolean> {
  await connection(); // request-time only: the check reads the clock, so it must not be prerendered
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value, process.env.SESSION_SECRET);
}

/** For pages: send visitors who are not logged in to the login form. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
