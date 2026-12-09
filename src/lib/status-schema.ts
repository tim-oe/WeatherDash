import { z } from "zod";

export const healthSchema = z.object({
  up: z.boolean(),
  database: z.enum(["online", "offline"]),
});

export const systemSchema = z.object({
  cpu_temp_c: z.number(),
  mem_available: z.number(),
  mem_used: z.number(),
  mem_percent: z.number(),
  disk_available: z.number(),
  disk_used: z.number(),
  disk_percent: z.number(),
  uptime: z.string(),
});

export const jobsSchema = z.object({
  jobs: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      next_run_time: z.string().nullable(),
    }),
  ),
});

export const spoolSchema = z.object({
  pending: z.number(),
  oldest_age_seconds: z.number().nullable(),
  segments: z.array(
    z.object({
      table: z.string(),
      name: z.string(),
    }),
  ),
});

export const storageSchema = z.object({
  folder: z.string(),
  mounted: z.boolean(),
  fstype: z.string().nullable(),
  last_push_time: z.string().nullable(),
  last_push_ok: z.boolean().nullable(),
});

export const sensorsSchema = z.object({
  sensors: z.array(
    z.object({
      name: z.string(),
      channel: z.number().nullable(),
      data_class: z.string(),
    }),
  ),
});

export type HealthStatus = z.infer<typeof healthSchema>;
export type SystemStatus = z.infer<typeof systemSchema>;
export type JobStatus = z.infer<typeof jobsSchema>;
export type SpoolStatus = z.infer<typeof spoolSchema>;
export type StorageStatus = z.infer<typeof storageSchema>;
export type SensorList = z.infer<typeof sensorsSchema>;
