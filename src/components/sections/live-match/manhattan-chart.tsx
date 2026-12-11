"use client";

import { useMemo, useState } from "react";
import { niceTicks } from "@/lib/chart-scale";
import type { OverPoint } from "@/lib/scoring/charts";
import { useChartWidth } from "./use-chart-width";

type ManhattanChartProps = {
  overs: OverPoint[];
  /** Length of the match, so the empty overs still have a slot. */
  totalOvers: number;
  color: string;
  ariaLabel: string;
};

const HEIGHT = 224;
const M = { top: 22, right: 12, bottom: 28, left: 36 };
const SURFACE = "var(--bg-solid)";
const text = (fill: string) => ({ fill: `var(${fill})`, fontFamily: "var(--font-jetbrains-mono), monospace", fontSize: 10.5 });

/** Bar with a 4px rounded top and a square base, growing from the baseline. */
function columnPath(x: number, baseline: number, width: number, height: number) {
  const r = Math.min(4, height, width / 2);
  return `M${x} ${baseline} V${baseline - height + r} Q${x} ${baseline - height} ${x + r} ${baseline - height} H${x + width - r} Q${x + width} ${baseline - height} ${x + width} ${baseline - height + r} V${baseline} Z`;
}

export function ManhattanChart({ overs, totalOvers, color, ariaLabel }: ManhattanChartProps) {
  const [ref, width] = useChartWidth();
  const [hover, setHover] = useState<number | null>(null);

  const slots = Math.max(totalOvers, overs.length, 1);
  const plotW = Math.max(120, width - M.left - M.right);
  const plotH = HEIGHT - M.top - M.bottom;
  const band = plotW / slots;
  const barW = Math.min(24, Math.max(4, band - 6)); // never wider than 24px; the rest of the band is air

  // leave headroom above the tallest bar for the wicket marker
  const maxRuns = Math.max(...overs.map((o) => o.runs), 1);
  const { max: yTop, ticks } = useMemo(() => niceTicks(maxRuns * 1.1), [maxRuns]);
  const sy = (value: number) => M.top + plotH - (value / yTop) * plotH;
  const baseline = sy(0);

  const labelEvery = Math.ceil(slots / 10);
  const tip = hover !== null ? overs.find((o) => o.over === hover) : undefined;
  const tipX = hover !== null ? M.left + (hover - 0.5) * band : 0;

  return (
    <div ref={ref} className="relative min-w-0 w-full">
      <svg width={width} height={HEIGHT} role="group" aria-label={ariaLabel} className="block">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={M.left} x2={M.left + plotW} y1={sy(tick)} y2={sy(tick)} stroke="var(--line)" strokeWidth={1} />
            <text x={M.left - 8} y={sy(tick) + 3.5} textAnchor="end" style={text("--fg-faint")}>
              {tick}
            </text>
          </g>
        ))}
        <line x1={M.left} x2={M.left + plotW} y1={baseline} y2={baseline} stroke="var(--line-strong)" strokeWidth={1} />

        {Array.from({ length: slots }, (_, i) => i + 1).map((over) => {
          const point = overs.find((o) => o.over === over);
          const cx = M.left + (over - 0.5) * band;
          const barH = point ? Math.max(0, baseline - sy(point.runs)) : 0;
          const lifted = hover === over;
          return (
            <g key={over}>
              {point && barH > 0 ? (
                <path
                  d={columnPath(cx - barW / 2, baseline, barW, barH)}
                  fill={color}
                  style={{ filter: lifted ? "brightness(1.3)" : undefined, transition: "filter 120ms" }}
                />
              ) : null}
              {point && point.wickets > 0 ? (
                <g>
                  <circle cx={cx} cy={Math.max(M.top - 6, baseline - barH - 11)} r={point.wickets > 1 ? 7.5 : 5} fill="var(--fg)" stroke={SURFACE} strokeWidth={2} />
                  {point.wickets > 1 ? (
                    <text x={cx} y={Math.max(M.top - 6, baseline - barH - 11) + 3.5} textAnchor="middle" style={{ ...text("--btn-fg"), fontWeight: 700 }}>
                      {point.wickets}
                    </text>
                  ) : null}
                </g>
              ) : null}
              {(over - 1) % labelEvery === 0 ? (
                <text x={cx} y={HEIGHT - 8} textAnchor="middle" style={text("--fg-faint")}>
                  {over}
                </text>
              ) : null}
              {/* the whole band is the hit target, not just the painted bar */}
              {point ? (
                <rect
                  x={M.left + (over - 1) * band}
                  y={M.top - 8}
                  width={band}
                  height={plotH + 8}
                  fill="transparent"
                  tabIndex={0}
                  role="img"
                  aria-label={`Over ${over}: ${point.runs} run${point.runs === 1 ? "" : "s"}${point.wickets ? `, ${point.wickets} wicket${point.wickets === 1 ? "" : "s"}` : ""}`}
                  className="outline-none focus-visible:stroke-[var(--accent)]"
                  strokeWidth={2}
                  onPointerEnter={() => setHover(over)}
                  onPointerDown={() => setHover(over)}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse") setHover(null);
                  }}
                  onFocus={() => setHover(over)}
                  onBlur={() => setHover(null)}
                />
              ) : null}
            </g>
          );
        })}
      </svg>

      {tip ? (
        <div
          role="status"
          className="pointer-events-none absolute z-10 w-40 rounded-md border border-border-strong bg-solid p-2.5 shadow-xl"
          style={{ left: Math.min(Math.max(tipX, 84), width - 84), top: 0, transform: "translateX(-50%)" }}
        >
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted">
            Over {tip.over}
            {tip.inProgress ? ` · ${tip.balls} ball${tip.balls === 1 ? "" : "s"} so far` : ""}
          </p>
          <p className="mt-0.5 font-mono text-lg font-semibold text-foreground">
            {tip.runs} <span className="text-xs font-normal text-muted">run{tip.runs === 1 ? "" : "s"}</span>
          </p>
          <p className="text-xs text-muted">
            {tip.wickets ? `${tip.wickets} wicket${tip.wickets === 1 ? "" : "s"} · ` : ""}
            {tip.cumRuns}/{tip.cumWickets} after
          </p>
        </div>
      ) : null}
    </div>
  );
}
