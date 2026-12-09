import { describe, expect, it } from "vitest";

import { healthSchema, jobsSchema, sensorsSchema, spoolSchema, storageSchema, systemSchema } from "./status-schema";

describe("status api contract", () => {
  it("accepts the station payloads", () => {
    expect(healthSchema.parse({ up: true, database: "online" }).database).toBe("online");
    expect(systemSchema.parse({
      cpu_temp_c: 48.2,
      mem_available: 100,
      mem_used: 50,
      mem_percent: 33.3,
      disk_available: 1000,
      disk_used: 200,
      disk_percent: 16.6,
      uptime: "3:04:05",
    }).uptime).toBe("3:04:05");
    expect(jobsSchema.parse({ jobs: [{ id: "sensor", name: "sensor", next_run_time: null }] }).jobs).toHaveLength(1);
    expect(spoolSchema.parse({ pending: 0, oldest_age_seconds: null, segments: [] }).pending).toBe(0);
    expect(storageSchema.parse({
      folder: "/mnt/backup/weather",
      mounted: true,
      fstype: "nfs4",
      last_push_time: "2026-01-15T12:00:00-06:00",
      last_push_ok: true,
    }).mounted).toBe(true);
    expect(
      sensorsSchema.parse({
        sensors: [
          { name: "outdoor", channel: null, data_class: "OutdoorData" },
          { name: "indoor_basement", channel: 3, data_class: "IndoorData" },
        ],
      }).sensors[1]?.channel,
    ).toBe(3);
  });

  it("rejects a health payload that is not online or offline", () => {
    expect(() => healthSchema.parse({ up: true, database: "down" })).toThrow();
  });
});
