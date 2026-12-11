/** A tidy axis: round tick values from 0 up to a maximum that covers the data. */
export function niceTicks(dataMax: number, approxCount = 4): { max: number; ticks: number[] } {
  if (!Number.isFinite(dataMax) || dataMax <= 0) return { max: 1, ticks: [0, 1] };
  const rough = dataMax / approxCount;
  const power = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / power;
  const step = (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10) * power;
  const max = Math.ceil(dataMax / step) * step;
  const ticks: number[] = [];
  for (let value = 0; value <= max + step / 1000; value += step) ticks.push(Number(value.toFixed(6)));
  return { max, ticks };
}

/** Whole-over tick labels for an x axis that runs 0 to `overs`, thinned out so they never crowd. */
export function overTicks(overs: number, maxLabels = 8): number[] {
  const step = Math.max(1, Math.ceil(overs / maxLabels));
  const ticks: number[] = [];
  for (let over = 0; over <= overs; over += step) ticks.push(over);
  if (ticks[ticks.length - 1] !== overs && overs - ticks[ticks.length - 1] >= step / 2) ticks.push(overs);
  return ticks;
}
