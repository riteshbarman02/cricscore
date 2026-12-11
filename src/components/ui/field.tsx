import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-md border border-border bg-card px-2.5 py-1.5 text-sm outline-none focus:border-accent";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{label}</span>
      {children}
    </label>
  );
}
