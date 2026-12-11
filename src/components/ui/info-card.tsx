import type { ReactNode } from "react";

type InfoCardProps = {
  title: string;
  children: ReactNode;
};

export function InfoCard({ title, children }: InfoCardProps) {
  return (
    <section className="frame p-4 sm:p-6">
      <h2 className="mb-3 text-xl font-extrabold leading-tight tracking-tight">{title}</h2>
      <div className="text-[0.95rem] text-muted">{children}</div>
    </section>
  );
}
