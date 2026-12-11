"use client";

import { useMemo } from "react";
import { chartColor } from "@/lib/chart-color";
import { overTicks } from "@/lib/chart-scale";
import type { DerivedView } from "@/lib/live-view";
import { overSeries, scoreAtOver, wormPoints } from "@/lib/scoring/charts";
import { ChartFrame, type LegendItem } from "./chart-frame";
import { LineChart, type LineSeries } from "./line-chart";
import { ManhattanChart } from "./manhattan-chart";

const formatOvers = (x: number) => (Number.isInteger(x) ? String(x) : `${Math.floor(x)}.${Math.round((x - Math.floor(x)) * 6)}`);
const uniqueSorted = (values: number[]) => [...new Set(values.map((v) => Number(v.toFixed(4))))].sort((a, b) => a - b);

export function GraphsTab({ view }: { view: DerivedView }) {
  const data = useMemo(
    () =>
      view.innings
        .filter((innings) => innings.hasOpeners)
        .map((innings) => ({
          innings,
          color: chartColor(innings.battingTeam.color),
          worm: wormPoints(innings.entries, innings.rules, innings.target),
          overs: overSeries(innings.entries, innings.rules, innings.target),
        }))
        .filter((item) => item.overs.length > 0),
    [view],
  );

  if (data.length === 0) {
    return <p className="text-sm text-muted">Graphs appear once the first ball has been bowled.</p>;
  }

  const totalOvers = data[0].innings.rules.overs;
  const multiple = data.length > 1;
  const target = data.find((d) => d.innings.target !== null)?.innings.target ?? null;

  // ---- score progression (worm) ----
  const wormSeries: LineSeries[] = data.map((d) => ({
    id: `innings-${d.innings.number}`,
    name: d.innings.battingTeam.name,
    color: d.color,
    points: d.worm.map((p) => ({ x: p.x, y: p.y, marker: p.wicket })),
    endLabel: `${d.innings.state.total}/${d.innings.state.wickets}`,
  }));
  const maxX = Math.max(...data.map((d) => d.worm[d.worm.length - 1].x));
  const wormSnaps = uniqueSorted([
    ...Array.from({ length: Math.min(totalOvers, Math.ceil(maxX)) + 1 }, (_, i) => i),
    ...data.map((d) => d.worm[d.worm.length - 1].x),
  ]);
  const wormReadout = (x: number) =>
    data.map((d) => {
      const at = scoreAtOver(d.worm, x);
      return { name: d.innings.battingTeam.name, color: d.color, value: at ? `${at.runs}/${at.wickets}` : "-", y: at ? at.runs : null };
    });
  const wormLegend: LegendItem[] = [
    ...(multiple ? data.map((d) => ({ label: d.innings.battingTeam.name, color: d.color, kind: "line" as const })) : []),
    { label: "Wicket", kind: "wicket" },
  ];

  // ---- run rate ----
  const rateSeries: LineSeries[] = data.map((d) => {
    const points = d.overs.filter((o) => o.runRate !== null).map((o) => ({ x: o.cumBalls / 6, y: o.runRate as number }));
    return {
      id: `rate-${d.innings.number}`,
      name: d.innings.battingTeam.name,
      color: d.color,
      points,
      endLabel: points.length ? points[points.length - 1].y.toFixed(1) : undefined,
    };
  });
  const rateSnaps = uniqueSorted(rateSeries.flatMap((s) => s.points.map((p) => p.x)));
  const rateReadout = (x: number) =>
    rateSeries.map((s) => {
      const point = s.points.find((p) => Math.abs(p.x - x) < 1e-3);
      return { name: s.name, color: s.color, value: point ? point.y.toFixed(2) : "-", y: point ? point.y : null };
    });
  const rateMax = Math.max(...rateSeries.flatMap((s) => s.points.map((p) => p.y)), 1);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <ChartFrame
        title="Score progression"
        subtitle={multiple ? "Runs after each ball" : `${data[0].innings.battingTeam.name}, runs after each ball`}
        legend={wormLegend}
        table={{
          columns: ["Overs", ...data.map((d) => d.innings.battingTeam.name)],
          rows: wormSnaps.map((x) => [formatOvers(x), ...wormReadout(x).map((r) => r.value)]),
        }}
      >
        <LineChart
          series={wormSeries}
          xMax={totalOvers}
          xTicks={overTicks(totalOvers)}
          yMax={Math.max(...data.flatMap((d) => d.worm.map((p) => p.y)), 1)}
          reference={target !== null ? { y: target, label: `Target ${target}` } : undefined}
          snapXs={wormSnaps}
          heading={(x) => (x === 0 ? "Start" : `After ${formatOvers(x)} ov`)}
          readout={wormReadout}
          ariaLabel={`Score progression chart. Use the left and right arrow keys to move between overs.${multiple ? "" : ` ${data[0].innings.battingTeam.name}.`}`}
        />
      </ChartFrame>

      <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${multiple ? "md:grid-cols-2" : ""}`}>
        {data.map((d) => (
          <ChartFrame
            key={d.innings.number}
            title={`${d.innings.battingTeam.name}: runs per over`}
            legend={[{ label: "Wicket", kind: "wicket" }]}
            table={{
              columns: ["Over", "Runs", "Wkts", "Total"],
              rows: d.overs.map((o) => [o.over, o.runs, o.wickets, `${o.cumRuns}/${o.cumWickets}`]),
            }}
          >
            <ManhattanChart
              overs={d.overs}
              totalOvers={totalOvers}
              color={d.color}
              ariaLabel={`${d.innings.battingTeam.name} runs per over. Each bar is one over; a dot marks an over with a wicket.`}
            />
          </ChartFrame>
        ))}
      </div>

      <ChartFrame
        title="Run rate"
        subtitle="Cumulative runs per over"
        legend={multiple ? rateSeries.map((s) => ({ label: s.name, color: s.color, kind: "line" as const })) : undefined}
        table={{
          columns: ["Overs", ...rateSeries.map((s) => s.name)],
          rows: rateSnaps.map((x) => [formatOvers(x), ...rateReadout(x).map((r) => r.value)]),
        }}
      >
        <LineChart
          series={rateSeries}
          xMax={totalOvers}
          xTicks={overTicks(totalOvers)}
          yMax={rateMax}
          yFormat={(v) => v.toFixed(0)}
          snapXs={rateSnaps}
          heading={(x) => `After ${formatOvers(x)} ov`}
          readout={rateReadout}
          ariaLabel={`Run rate chart. Use the left and right arrow keys to move between overs.${multiple ? "" : ` ${rateSeries[0].name}.`}`}
        />
      </ChartFrame>
    </div>
  );
}
