type PageHeadingProps = {
  title: string;
  description?: string;
  kicker?: string;
};

export function PageHeading({ title, description, kicker }: PageHeadingProps) {
  return (
    <div className="mb-8 grid gap-3">
      {kicker ? <span className="kicker">{kicker}</span> : null}
      <h1 className="font-serif text-[clamp(2.2rem,9vw,3.6rem)] leading-[1.04] tracking-[-0.02em]">{title}</h1>
      {description ? <p className="max-w-[60ch] text-muted">{description}</p> : null}
    </div>
  );
}
