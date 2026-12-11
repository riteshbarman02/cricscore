"use client";

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { niceTicks } from "@/lib/chart-scale";
import { useChartWidth } from "./use-chart-width";

export type LinePoint = { x: number; y: number; marker?: boolean };

export type LineSeries = {
  id: string;
  name: string;
  /** Mark colour. Labels and values use text colours, never this. */
  color: string;
  points: LinePoint[];
  /** Short value printed beside the last point (the one direct label). */
  endLabel?: string;
};

export type ReadoutRow = { name: string; color: string; value: string; y: number | null };

type LineChartProps = {
  series: LineSeries[];
  xMax: number;
  xTicks: number[];
  yMax: number;
  yFormat?: (value: number) => string;
  reference?: { y: number; label: string };
  /** Positions (in x units) the crosshair snaps to. */
  snapXs: number[];
  heading: (x: number) => string;
  readout: (x: number) => ReadoutRow[];
  ariaLabel: string;
};

const HEIGHT = 224;
const M = { top: 16, right: 16, bottom: 28, left: 40 };
const SURFACE = "var(--bg-solid)";
const text = (fill: string) => ({ fill: `var(${fill})`, fontFamily: "var(--font-jetbrains-mono), monospace", fontSize: 10.5 });

export function LineChart({ series, xMax, xTicks, yMax, yFormat = String, reference, snapXs, heading, readout, ariaLabel }: LineChartProps) {
  const [ref, width] = useChartWidth();
  const [active, setActive] = useState<number | null>(null);

  const plotW = Math.max(120, width - M.left - M.right);
  const plotH = HEIGHT - M.top - M.bottom;
  const { max: yTop, ticks: yTicks } = useMemo(() => niceTicks(Math.max(yMax, reference?.y ?? 0)), [yMax, reference?.y]);

  const sx = (x: number) => M.left + (xMax > 0 ? (x / xMax) * plotW : 0);
  const sy = (y: number) => M.top + plotH - (y / yTop) * plotH;

  const nearest = (x: number) => snapXs.reduce((best, value, index) => (Math.abs(value - x) < Math.abs(snapXs[best] - x) ? index : best), 0);

  const onMove = (event: PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setActive(nearest(((event.clientX - box.left) / box.width) * xMax));
  };

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    const last = snapXs.length - 1;
    const moves: Record<string, (i: number | null) => number | null> = {
      ArrowRight: (i) => Math.min((i ?? -1) + 1, last),
      ArrowLeft: (i) => Math.max((i ?? last + 1) - 1, 0),
      Home: () => 0,
      End: () => last,
      Escape: () => null,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setActive(move);
  };

  const activeX = active !== null ? snapXs[active] : null;
  const rows = activeX !== null ? readout(activeX) : [];

  // end labels: one per series, nudged below the dot when two ends sit close together
  const labels = series
    .filter((s) => s.endLabel && s.points.length > 0)
    .map((s) => ({ s, p: s.points[s.points.length - 1] }))
    .sort((a, b) => a.p.y - b.p.y)
    .reduce<{ s: LineSeries; x: number; y: number }[]>((placed, { s, p }) => {
      const ex = sx(p.x);
      const ey = sy(p.y);
      const previous = placed[placed.length - 1];
      const above = Math.max(M.top + 8, ey - 10);
      const y = previous && Math.abs(above - previous.y) < 14 ? Math.min(M.top + plotH - 4, ey + 18) : above;
      placed.push({ s, x: ex, y });
      return placed;
    }, []);

  return (
    <div ref={ref} className="relative min-w-0 w-full">
      <svg
        width={width}
        height={HEIGHT}
        role="group"
        aria-label={ariaLabel}
        tabIndex={0}
        onKeyDown={onKey}
        onFocus={() => setActive((current) => current ?? snapXs.length - 1)}
        onBlur={() => setActive(null)}
        className="block touch-pan-y rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
      >
        {/* recessive hairline grid and axes */}
        {yTicks.map((tick) => (
          <g key={tick}>
            <line x1={M.left} x2={M.left + plotW} y1={sy(tick)} y2={sy(tick)} stroke="var(--line)" strokeWidth={1} />
            <text x={M.left - 8} y={sy(tick) + 3.5} textAnchor="end" style={text("--fg-faint")}>
              {yFormat(tick)}
            </text>
          </g>
        ))}
        <line x1={M.left} x2={M.left + plotW} y1={sy(0)} y2={sy(0)} stroke="var(--line-strong)" strokeWidth={1} />
        {xTicks.map((tick) => (
          <text key={tick} x={sx(tick)} y={HEIGHT - 8} textAnchor="middle" style={text("--fg-faint")}>
            {tick}
          </text>
        ))}

        {reference ? (
          <g>
            <line x1={M.left} x2={M.left + plotW} y1={sy(reference.y)} y2={sy(reference.y)} stroke="var(--fg-faint)" strokeWidth={1} />
            <text x={M.left + 4} y={sy(reference.y) - 6} textAnchor="start" style={text("--fg-muted")}>
              {reference.label}
            </text>
          </g>
        ) : null}

        {/* crosshair */}
        {activeX !== null ? <line x1={sx(activeX)} x2={sx(activeX)} y1={M.top} y2={M.top + plotH} stroke="var(--line-strong)" strokeWidth={1} /> : null}

        {series.map((s) => (
          <g key={s.id}>
            <path
              d={s.points.map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {s.points.map((p, i) =>
              p.marker ? <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={4} fill={s.color} stroke={SURFACE} strokeWidth={2} /> : null,
            )}
            {s.points.length > 0 ? (
              <circle cx={sx(s.points[s.points.length - 1].x)} cy={sy(s.points[s.points.length - 1].y)} r={5} fill={s.color} stroke={SURFACE} strokeWidth={2} />
            ) : null}
          </g>
        ))}

        {labels.map(({ s, x, y }) => (
          <text key={s.id} x={x} y={y} textAnchor="end" style={{ ...text("--fg"), fontWeight: 600, fontSize: 11 }}>
            {s.endLabel}
          </text>
        ))}

        {/* hover dots for the snapped position */}
        {activeX !== null
          ? rows.map((row) =>
              row.y !== null ? <circle key={row.name} cx={sx(activeX)} cy={sy(row.y)} r={5} fill={row.color} stroke={SURFACE} strokeWidth={2} /> : null,
            )
          : null}

        {/* the pointer target is the whole plot, so a reader aims at an over, never at a 2px line */}
        <rect
          x={M.left}
          y={M.top}
          width={plotW}
          height={plotH}
          fill="transparent"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setActive(null);
          }}
        />
      </svg>

      {activeX !== null && rows.length > 0 ? (
        <div
          role="status"
          className="pointer-events-none absolute z-10 w-44 rounded-md border border-border-strong bg-solid p-2.5 shadow-xl"
          style={{ left: Math.min(Math.max(sx(activeX), 92), width - 92), top: 4, transform: "translateX(-50%)" }}
        >
          <p className="mb-1 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted">{heading(activeX)}</p>
          {rows.map((row) => (
            <p key={row.name} className="flex items-center gap-2 text-xs">
              <span aria-hidden className="inline-block h-0.5 w-3 flex-none rounded-full" style={{ background: row.color }} />
              <span className="min-w-0 truncate text-muted">{row.name}</span>
              <strong className="ml-auto font-mono text-sm font-semibold text-foreground">{row.value}</strong>
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
