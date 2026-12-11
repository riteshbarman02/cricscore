import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
};

const styles = {
  primary: "border-transparent bg-[var(--btn-bg)] text-[var(--btn-fg)] shadow-[0_8px_24px_-12px_var(--accent)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-10px_var(--accent)]",
  ghost: "border-white/20 bg-white/8 text-foreground backdrop-blur-md hover:border-accent",
};

/** 44px minimum height: comfortable to hit with a thumb. */
export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-[0.95rem] font-semibold transition disabled:pointer-events-none disabled:opacity-60 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
