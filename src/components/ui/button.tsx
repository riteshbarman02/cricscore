import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
};

const styles = {
  primary: "bg-accent text-accent-foreground hover:opacity-90",
  ghost: "border border-border bg-card text-foreground hover:bg-background",
};

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-60 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
