"use client";

import { useEffect, type ReactNode } from "react";

type SheetProps = {
  open: boolean;
  title: string;
  /** Leave out to make the sheet impossible to dismiss (the scorer must make a choice). */
  onClose?: () => void;
  children: ReactNode;
};

/** A bottom sheet on phones, a centred dialog on wider screens. */
export function Sheet({ open, title, onClose, children }: SheetProps) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className={`absolute inset-0 bg-black/60 ${onClose ? "" : "cursor-default"}`}
      />
      <div className="relative max-h-[88vh] w-full overflow-y-auto rounded-t-[28px] border border-white/20 bg-[#0f2b1c]/90 p-4 backdrop-blur-2xl pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-[28px]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold leading-tight">{title}</h2>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-11 flex-none place-items-center rounded-md border border-border-strong text-lg"
            >
              ✕
            </button>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  );
}
