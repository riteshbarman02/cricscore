type PageHeadingProps = {
  title: string;
  description?: string;
  kicker?: string;
};

export function PageHeading({ title, description, kicker }: PageHeadingProps) {
  return (
    <div className="mb-8 grid gap-3">
      {kicker ? <span className="kicker">{kicker}</span> : null}
      <h1 className="display-title">{title}</h1>
      {description ? <p className="max-w-[60ch] text-muted">{description}</p> : null}
    </div>
  );
}
