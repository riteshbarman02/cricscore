type StatTileProps = {
  label: string;
  value: string | number;
  /** A small line under the value, such as "off 18 balls". */
  hint?: string;
};

/** One number with its name. Values use the plain sans face, as figures should. */
export function StatTile({ label, value, hint }: StatTileProps) {
  return (
    <div className="rounded-md border border-border bg-input px-3 py-2.5">
      <p className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-faint">{label}</p>
      <p className="mt-0.5 text-2xl font-semibold leading-tight text-foreground">{value}</p>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
