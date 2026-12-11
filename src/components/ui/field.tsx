import type { ReactNode } from "react";

/** text-base keeps iOS from zooming the page when an input is focused. */
export const inputClass =
  "block min-h-11 w-full rounded-xl border border-white/20 bg-input px-3.5 py-2 text-base text-foreground outline-none placeholder:text-faint focus:border-accent";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">{label}</span>
      {children}
    </label>
  );
}
