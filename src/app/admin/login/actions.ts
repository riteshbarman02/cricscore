"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/admin-password";
import { createLimiter } from "@/lib/rate-limit";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSession } from "@/lib/session";

export type LoginState = { error?: string };

// 5 attempts per minute per address
const limiter = createLimiter(5, 60_000);

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const requestHeaders = await headers();
  const address = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  const attempt = limiter.check(address);
  if (!attempt.ok) return { error: `Too many attempts. Try again in ${attempt.retryAfterSeconds}s.` };

  const password = String(formData.get("password") ?? "");
  if (!verifyPassword(password, process.env.ADMIN_PASSWORD_HASH)) return { error: "Wrong password." };

  limiter.reset(address);
  const store = await cookies();
  store.set(SESSION_COOKIE, signSession(process.env.SESSION_SECRET ?? ""), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  redirect("/players");
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/");
}
