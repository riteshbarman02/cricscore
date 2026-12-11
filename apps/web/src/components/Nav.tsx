"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui";

export default function Nav() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();
  const link = "text-sm font-medium text-slate-700 hover:text-green-700";
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-green-700">
          🏏 CricScore
        </Link>
        <nav className="flex flex-1 items-center gap-4 overflow-x-auto">
          <Link href="/players" className={link}>
            Players
          </Link>
          {user && (
            <>
              <Link href="/dashboard" className={link}>
                Dashboard
              </Link>
              <Link href="/teams" className={link}>
                Teams
              </Link>
              <Link href="/matches/new" className={link}>
                New match
              </Link>
            </>
          )}
        </nav>
        {!loading &&
          (user ? (
            <div className="flex items-center gap-2">
              <Link href="/profile" className={link}>
                {user.full_name}
              </Link>
              <Button
                variant="outline"
                onClick={() => {
                  logout();
                  router.push("/");
                }}
              >
                Log out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className={link}>
                Log in
              </Link>
              <Link href="/register">
                <Button>Sign up</Button>
              </Link>
            </div>
          ))}
      </div>
    </header>
  );
}
