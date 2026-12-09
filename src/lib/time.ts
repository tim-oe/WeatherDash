export type ZonedParts = {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  second: string;
};

export function stationTimeZone(): string {
  return process.env.STATION_TZ || "America/Chicago";
}

export function zonedParts(instant: Date, timeZone: string): ZonedParts {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts: Partial<ZonedParts> = {};
  for (const part of format.formatToParts(instant)) {
    if (part.type === "year" || part.type === "month" || part.type === "day" || part.type === "hour" || part.type === "minute" || part.type === "second") {
      parts[part.type] = part.value;
    }
  }
  if (parts.hour === "24") parts.hour = "00";
  return parts as ZonedParts;
}

function zoneOffsetMs(instant: Date, timeZone: string): number {
  const parts = zonedParts(instant, timeZone);
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return asUtc - instant.getTime();
}

export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const first = utcGuess - zoneOffsetMs(new Date(utcGuess), timeZone);
  return new Date(utcGuess - zoneOffsetMs(new Date(first), timeZone));
}

export function stationDateStamp(instant: Date, timeZone: string): string {
  const parts = zonedParts(instant, timeZone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function shiftStationDate(stamp: string, days: number, timeZone: string): string {
  const [year, month, day] = stamp.split("-").map(Number);
  const noon = zonedTimeToUtc(year, month, day, 12, 0, 0, timeZone);
  return stationDateStamp(new Date(noon.getTime() + days * 24 * 60 * 60 * 1000), timeZone);
}

export function stationDayBounds(now: Date, timeZone: string): { start: Date; end: Date; stamp: string } {
  const stamp = stationDateStamp(now, timeZone);
  const [year, month, day] = stamp.split("-").map(Number);
  const start = zonedTimeToUtc(year, month, day, 0, 0, 0, timeZone);
  const next = shiftStationDate(stamp, 1, timeZone);
  const [ny, nm, nd] = next.split("-").map(Number);
  const end = zonedTimeToUtc(ny, nm, nd, 0, 0, 0, timeZone);
  return { start, end, stamp };
}

export function stationDays(now: Date, timeZone: string, count: number): string[] {
  const today = stationDateStamp(now, timeZone);
  const stamps: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    stamps.push(shiftStationDate(today, -offset, timeZone));
  }
  return stamps;
}

export function previousStationDate(now: Date, timeZone: string): string {
  return shiftStationDate(stationDateStamp(now, timeZone), -1, timeZone);
}

export function formatUtcSql(instant: Date): string {
  return instant.toISOString().slice(0, 19).replace("T", " ");
}

export function parseUtcDateTime(value: string): Date {
  const trimmed = value.trim().replace(" ", "T").replace(/(\.\d{3})\d+/, "$1");
  const iso = trimmed.endsWith("Z") ? trimmed : `${trimmed}Z`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw new Error(`bad timestamp ${value}`);
  return date;
}

export function formatStationTime(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(instant);
}
