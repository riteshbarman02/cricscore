"use client";

import { useState, type ReactNode } from "react";

export type LegendItem = {
  label: string;
  /** Series colour for the key. Text itself never takes the series colour. */
  color?: string;
  kind: "line" | "bar" | "wicket";
};

export type ChartTable = {
  columns: string[];
  rows: (string | number)[][];
};

function Key({ item }: { item: LegendItem }) {
  if (item.kind === "wicket") {
    return <span aria-hidden className="inline-block size-2.5 rounded-full border-2 border-solid bg-foreground" style={{ borderColor: "var(--bg-solid)", boxShadow: "0 0 0 1px var(--line-strong)" }} />;
  }
  if (item.kind === "bar") return <span aria-hidden className="inline-block h-3 w-2.5 rounded-t-[3px]" style={{ background: item.color }} />;
  return <span aria-hidden className="inline-block h-0.5 w-4 rounded-full" style={{ background: item.color }} />;
}

type ChartFrameProps = {
  title: string;
  subtitle?: string;
  legend?: LegendItem[];
  /** Every chart has a table twin: the same numbers without needing to see colour or hover. */
  table: ChartTable;
  children: ReactNode;
};

export function ChartFrame({ title, subtitle, legend, table, children }: ChartFrameProps) {
  const [showTable, setShowTable] = useState(false);

  return (
    <section className="frame grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 p-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl leading-tight">{title}</h2>
          {subtitle ? <p className="text-sm text-muted">{subtitle}</p> : null}
        </div>
        <button
          type="button"
          onClick={() => setShowTable((value) => !value)}
          aria-pressed={showTable}
          className="min-h-9 flex-none rounded-md border border-border-strong px-2.5 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-muted hover:border-accent"
        >
          {showTable ? "Chart" : "Table"}
        </button>
      </header>

      {legend && legend.length > 0 ? (
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          {legend.map((item) => (
            <li key={item.label} className="inline-flex items-center gap-2">
              <Key item={item} />
              {item.label}
            </li>
          ))}
        </ul>
      ) : null}

      {showTable ? (
        <div className="max-h-72 overflow-auto rounded-md border border-border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th key={column} scope="col" className="sticky top-0 bg-solid px-3 py-2 text-right font-mono text-[0.65rem] font-normal uppercase tracking-[0.12em] text-faint first:text-left">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <tr key={index} className="border-t border-border">
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className={`px-3 py-1.5 font-mono ${cellIndex === 0 ? "text-left text-muted" : "text-right"}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  );
}
