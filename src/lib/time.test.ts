import { describe, expect, it } from "vitest";

import { parseUtcDateTime, previousStationDate, shiftStationDate, stationDateStamp, stationDayBounds, zonedTimeToUtc } from "./time";

const CHICAGO = "America/Chicago";

describe("station time", () => {
  it("converts a winter midnight in Chicago to UTC", () => {
    expect(zonedTimeToUtc(2026, 1, 15, 0, 0, 0, CHICAGO).toISOString()).toBe("2026-01-15T06:00:00.000Z");
  });

  it("converts a summer midnight in Chicago to UTC", () => {
    expect(zonedTimeToUtc(2026, 7, 15, 0, 0, 0, CHICAGO).toISOString()).toBe("2026-07-15T05:00:00.000Z");
  });

  it("bounds today's rainfall on the station civil day", () => {
    const now = new Date("2026-01-15T18:30:00.000Z");
    const bounds = stationDayBounds(now, CHICAGO);
    expect(bounds.stamp).toBe("2026-01-15");
    expect(bounds.start.toISOString()).toBe("2026-01-15T06:00:00.000Z");
    expect(bounds.end.toISOString()).toBe("2026-01-16T06:00:00.000Z");
  });

  it("steps across a month boundary", () => {
    expect(shiftStationDate("2026-12-01", -1, CHICAGO)).toBe("2026-11-30");
    expect(previousStationDate(new Date("2026-12-01T18:00:00.000Z"), CHICAGO)).toBe("2026-11-30");
  });

  it("reads a stored UTC datetime", () => {
    expect(parseUtcDateTime("2026-01-15 06:00:00.123456").toISOString()).toBe("2026-01-15T06:00:00.123Z");
    expect(stationDateStamp(parseUtcDateTime("2026-01-15 05:30:00"), CHICAGO)).toBe("2026-01-14");
  });
});
