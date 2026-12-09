import { formatStationTime, stationTimeZone } from "@/lib/time";

export function chartPoints(rows: { at: Date; value: number }[]) {
  const timeZone = stationTimeZone();
  return rows.map((row) => ({ label: formatStationTime(row.at, timeZone), value: row.value }));
}
