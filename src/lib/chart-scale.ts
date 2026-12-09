export type ChartScale = {
  min: number;
  max: number;
  step: number;
  ticks: number[];
};

export function chartScale(min: number, max: number, count = 4): ChartScale {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1, step: 1, ticks: [0, 1] };
  let low = Math.min(min, max);
  let high = Math.max(min, max);
  if (low === high) {
    const pad = Math.abs(low) > 0 ? Math.abs(low) * 0.05 : 1;
    low -= pad;
    high += pad;
  }
  const step = niceStep(high - low, count);
  const start = Math.floor(low / step) * step;
  const end = Math.ceil(high / step) * step;
  const steps = Math.max(1, Math.round((end - start) / step));
  const ticks: number[] = [];
  for (let index = 0; index <= steps; index += 1) ticks.push(clean(start + index * step, step));
  return { min: ticks[0] ?? start, max: ticks[ticks.length - 1] ?? end, step, ticks };
}

export function scaleText(value: number, step: number): string {
  if (!Number.isFinite(value)) return "";
  if (step >= 1) return Math.round(value).toString();
  const digits = Math.min(2, Math.max(1, Math.ceil(-Math.log10(step))));
  return value.toFixed(digits);
}

function niceStep(span: number, count: number): number {
  const raw = span / Math.max(count - 1, 1);
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  const nice = fraction >= 7.5 ? 10 : fraction >= 3.5 ? 5 : fraction >= 1.5 ? 2 : 1;
  return nice * power;
}

function clean(value: number, step: number): number {
  const digits = step >= 1 ? 6 : Math.min(8, Math.ceil(-Math.log10(step)) + 2);
  return Number(value.toFixed(digits));
}
