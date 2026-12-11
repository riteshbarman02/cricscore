import clsx from "clsx";
import type { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes } from "react";

type Variant = "primary" | "outline" | "danger" | "accent" | "ghost";

export function Button({
  variant = "primary",
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...p}
      className={clsx(
        "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-green-700 text-white hover:bg-green-800",
        variant === "outline" && "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
        variant === "danger" && "bg-red-600 text-white hover:bg-red-700",
        variant === "accent" && "bg-amber-500 text-slate-900 hover:bg-amber-400",
        variant === "ghost" && "text-slate-700 hover:bg-slate-100",
        className,
      )}
    />
  );
}

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={clsx("rounded-lg border border-slate-200 bg-white p-4 shadow-sm", className)} />;
}

export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...p}
      className={clsx(
        "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700",
        className,
      )}
    />
  );
}

export function Select({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...p}
      className={clsx(
        "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700",
        className,
      )}
    />
  );
}

export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <label className={clsx("mb-1 block text-xs font-medium text-slate-600", className)}>{children}</label>;
}

export function Badge({
  tone = "slate",
  children,
}: {
  tone?: "green" | "amber" | "red" | "slate";
  children: React.ReactNode;
}) {
  return (
    <span
      className={clsx(
        "inline-block rounded px-2 py-0.5 text-xs font-semibold",
        tone === "green" && "bg-green-100 text-green-800",
        tone === "amber" && "bg-amber-100 text-amber-800",
        tone === "red" && "bg-red-100 text-red-700",
        tone === "slate" && "bg-slate-100 text-slate-700",
      )}
    >
      {children}
    </span>
  );
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  return children ? <p className="text-sm text-red-600">{children}</p> : null;
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "live") return <Badge tone="red">● LIVE</Badge>;
  if (status === "innings_break") return <Badge tone="amber">Innings break</Badge>;
  if (status === "completed") return <Badge tone="green">Completed</Badge>;
  return <Badge>Upcoming</Badge>;
}
