import { connection } from "next/server";

import type { HealthStatus, JobStatus, SensorList, SpoolStatus, StorageStatus, SystemStatus } from "./status-schema";
import { healthSchema, jobsSchema, sensorsSchema, spoolSchema, storageSchema, systemSchema } from "./status-schema";

async function statusGet<T>(path: string, schema: { parse: (data: unknown) => T }): Promise<T> {
  await connection();
  const base = process.env.STATUS_API_BASE;
  const token = process.env.STATUS_API_TOKEN;
  if (!base || !token) throw new Error("STATUS_API_BASE and STATUS_API_TOKEN are not set");
  const response = await fetch(new URL(path, base.endsWith("/") ? base : `${base}/`), {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return schema.parse(await response.json());
}

export function getHealth(): Promise<HealthStatus> {
  return statusGet("/api/health", healthSchema);
}

export function getSystem(): Promise<SystemStatus> {
  return statusGet("/api/system", systemSchema);
}

export function getJobs(): Promise<JobStatus> {
  return statusGet("/api/jobs", jobsSchema);
}

export function getSpool(): Promise<SpoolStatus> {
  return statusGet("/api/spool", spoolSchema);
}

export function getStorage(): Promise<StorageStatus> {
  return statusGet("/api/storage", storageSchema);
}

export function getSensors(): Promise<SensorList> {
  return statusGet("/api/sensors", sensorsSchema);
}
