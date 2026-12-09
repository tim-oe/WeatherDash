const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

export type SeriesPoint = { label: string; value: number };

export function downsample<T>(rows: T[], max: number): T[] {
  if (max < 2 || rows.length <= max) return rows;
  const out: T[] = [];
  const step = (rows.length - 1) / (max - 1);
  for (let index = 0; index < max; index += 1) out.push(rows[Math.round(index * step)] as T);
  return out;
}

export function windBins(points: { windDirDeg: number; windAvgMs: number }[]): SeriesPoint[] {
  const sums = Array.from({ length: 8 }, () => 0);
  const counts = Array.from({ length: 8 }, () => 0);
  for (const point of points) {
    if (point.windAvgMs <= 0) continue;
    const index = Math.round((((point.windDirDeg % 360) + 360) % 360) / 45) % 8;
    sums[index] += point.windAvgMs;
    counts[index] += 1;
  }
  return COMPASS.map((label, index) => ({ label, value: counts[index] ? sums[index] / counts[index] : 0 }));
}

export function dailyRain(points: { day: string; rainDeltaMm: number }[], days: string[]): SeriesPoint[] {
  const totals = new Map(days.map((day) => [day, 0]));
  for (const point of points) {
    if (!totals.has(point.day)) continue;
    totals.set(point.day, (totals.get(point.day) ?? 0) + point.rainDeltaMm);
  }
  return days.map((day) => ({ label: day.slice(5), value: totals.get(day) ?? 0 }));
}
