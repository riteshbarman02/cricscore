import type { ReactNode } from "react";

type InfoCardProps = {
  title: string;
  children: ReactNode;
};

export function InfoCard({ title, children }: InfoCardProps) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h2 className="mb-2 font-medium">{title}</h2>
      <div className="text-sm text-muted">{children}</div>
    </section>
  );
}
