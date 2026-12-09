import { bigint, datetime, decimal, int, mysqlTable, smallint, tinyint } from "drizzle-orm/mysql-core";

/**
 * Read-only view of the WeatherWatch schema.
 * WeatherWatch owns migrations. Refresh this file with `npm run db:pull`
 * against the station database; do not generate or run migrations here.
 * `raw` JSON columns are omitted so a query cannot pull them by accident.
 */

function readTime() {
  return datetime("read_time", { mode: "string", fsp: 6 }).notNull();
}

export const outdoorSensor = mysqlTable("outdoor_sensor", {
  id: bigint("id", { mode: "number", unsigned: true }).notNull(),
  readTime: readTime(),
  batteryOk: tinyint("battery_ok").notNull(),
  sensorId: smallint("sensor_id", { unsigned: true }).notNull(),
  temperatureF: decimal("temperature_f", { precision: 5, scale: 2 }).notNull(),
  humidity: tinyint("humidity", { unsigned: true }).notNull(),
  pressure: decimal("pressure", { precision: 6, scale: 2 }).notNull(),
  rainCumMm: decimal("rain_cum_mm", { precision: 7, scale: 2 }).notNull(),
  rainDeltaMm: decimal("rain_delta_mm", { precision: 7, scale: 2 }).notNull(),
  windAvgMs: decimal("wind_avg_m_s", { precision: 5, scale: 2 }).notNull(),
  windMaxMs: decimal("wind_max_m_s", { precision: 5, scale: 2 }).notNull(),
  windDirDeg: smallint("wind_dir_deg", { unsigned: true }).notNull(),
  lightLux: int("light_lux", { unsigned: true }).notNull(),
  uv: decimal("uv", { precision: 5, scale: 2 }).notNull(),
});

export const indoorSensor = mysqlTable("indoor_sensor", {
  id: bigint("id", { mode: "number", unsigned: true }).notNull(),
  readTime: readTime(),
  batteryOk: tinyint("battery_ok").notNull(),
  sensorId: smallint("sensor_id", { unsigned: true }).notNull(),
  channel: smallint("channel", { unsigned: true }).notNull(),
  temperatureF: decimal("temperature_f", { precision: 5, scale: 2 }).notNull(),
  humidity: tinyint("humidity", { unsigned: true }).notNull(),
});

export const lightSensor = mysqlTable("light_sensor", {
  id: bigint("id", { mode: "number", unsigned: true }).notNull(),
  readTime: readTime(),
  lux: decimal("lux", { precision: 8, scale: 2 }).notNull(),
  visible: int("visible", { unsigned: true }).notNull(),
  infrared: int("infrared", { unsigned: true }).notNull(),
});

export const aqiSensor = mysqlTable("aqi_sensor", {
  id: bigint("id", { mode: "number", unsigned: true }).notNull(),
  readTime: readTime(),
  pm1Atmos: int("pm_1_0_conctrt_atmosph", { unsigned: true }).notNull(),
  pm25Atmos: int("pm_2_5_conctrt_atmosph", { unsigned: true }).notNull(),
  pm10Atmos: int("pm_10_conctrt_atmosph", { unsigned: true }).notNull(),
});

export const piMetrics = mysqlTable("pi_metrics", {
  id: bigint("id", { mode: "number", unsigned: true }).notNull(),
  readTime: readTime(),
  memAvailable: bigint("mem_available", { mode: "number", unsigned: true }).notNull(),
  memUsed: bigint("mem_used", { mode: "number", unsigned: true }).notNull(),
  memPercent: decimal("mem_percent", { precision: 4, scale: 2 }).notNull(),
  diskAvailable: bigint("disk_available", { mode: "number", unsigned: true }).notNull(),
  diskUsed: bigint("disk_used", { mode: "number", unsigned: true }).notNull(),
  diskPercent: decimal("disk_percent", { precision: 4, scale: 2 }).notNull(),
  cpuTempC: decimal("cpu_temp_c", { precision: 5, scale: 2 }).notNull(),
});

export const sdrMetrics = mysqlTable("sdr_metrics", {
  id: bigint("id", { mode: "number", unsigned: true }).notNull(),
  startTime: datetime("start_time", { mode: "string", fsp: 6 }).notNull(),
  endTime: datetime("end_time", { mode: "string", fsp: 6 }).notNull(),
  durationSec: smallint("duration_sec", { unsigned: true }).notNull(),
  sensorCnt: smallint("sensor_cnt", { unsigned: true }).notNull(),
});
