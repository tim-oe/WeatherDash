import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { connection } from "next/server";

import { getDb } from "./db";
import { bitFlag, num } from "./format";
import { aqiSensor, indoorSensor, lightSensor, outdoorSensor, piMetrics, sdrMetrics } from "./schema";
import { formatUtcSql, parseUtcDateTime, stationDateStamp, stationDayBounds, stationTimeZone, zonedTimeToUtc } from "./time";

export async function stationNow(): Promise<Date> {
  await connection();
  return new Date();
}

export type OutdoorReading = {
  at: Date;
  batteryOk: boolean;
  temperatureF: number;
  humidity: number;
  pressure: number;
  rainDeltaMm: number;
  windAvgMs: number;
  windMaxMs: number;
  windDirDeg: number;
  lux: number;
  uv: number;
};

export type IndoorReading = {
  at: Date;
  channel: number;
  batteryOk: boolean;
  temperatureF: number;
  humidity: number;
};

export type AirReading = {
  at: Date;
  pm1: number;
  pm25: number;
  pm10: number;
};

export type LightReading = {
  at: Date;
  lux: number;
  visible: number;
  infrared: number;
};

export type PiReading = {
  at: Date;
  cpuTempC: number;
  memPercent: number;
  memAvailable: number;
  memUsed: number;
  diskPercent: number;
  diskAvailable: number;
  diskUsed: number;
};

export type SdrReading = {
  at: Date;
  durationSec: number;
  sensorCnt: number;
};

function weekStart(now: Date): Date {
  const timeZone = stationTimeZone();
  const stamp = stationDateStamp(now, timeZone);
  const [year, month, day] = stamp.split("-").map(Number);
  const today = zonedTimeToUtc(year, month, day, 0, 0, 0, timeZone);
  return new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
}

function mapOutdoor(row: {
  readTime: string;
  batteryOk: number;
  temperatureF: string;
  humidity: number;
  pressure: string;
  rainDeltaMm: string;
  windAvgMs: string;
  windMaxMs: string;
  windDirDeg: number;
  lightLux: number;
  uv: string;
}): OutdoorReading {
  return {
    at: parseUtcDateTime(row.readTime),
    batteryOk: bitFlag(row.batteryOk),
    temperatureF: num(row.temperatureF),
    humidity: num(row.humidity),
    pressure: num(row.pressure),
    rainDeltaMm: num(row.rainDeltaMm),
    windAvgMs: num(row.windAvgMs),
    windMaxMs: num(row.windMaxMs),
    windDirDeg: num(row.windDirDeg),
    lux: num(row.lightLux),
    uv: num(row.uv),
  };
}

const outdoorColumns = {
  readTime: outdoorSensor.readTime,
  batteryOk: outdoorSensor.batteryOk,
  temperatureF: outdoorSensor.temperatureF,
  humidity: outdoorSensor.humidity,
  pressure: outdoorSensor.pressure,
  rainDeltaMm: outdoorSensor.rainDeltaMm,
  windAvgMs: outdoorSensor.windAvgMs,
  windMaxMs: outdoorSensor.windMaxMs,
  windDirDeg: outdoorSensor.windDirDeg,
  lightLux: outdoorSensor.lightLux,
  uv: outdoorSensor.uv,
};

export async function latestOutdoor(): Promise<OutdoorReading | null> {
  await connection();
  const rows = await getDb().select(outdoorColumns).from(outdoorSensor).orderBy(desc(outdoorSensor.readTime)).limit(1);
  return rows[0] ? mapOutdoor(rows[0]) : null;
}

export async function outdoorSince(since: Date): Promise<OutdoorReading[]> {
  await connection();
  const rows = await getDb()
    .select(outdoorColumns)
    .from(outdoorSensor)
    .where(gte(outdoorSensor.readTime, formatUtcSql(since)))
    .orderBy(asc(outdoorSensor.readTime))
    .limit(5000);
  return rows.map(mapOutdoor);
}

export async function outdoorWeek(now?: Date): Promise<OutdoorReading[]> {
  return outdoorSince(weekStart(now ?? (await stationNow())));
}

export async function rainfallToday(now?: Date): Promise<number> {
  await connection();
  const instant = now ?? new Date();
  const bounds = stationDayBounds(instant, stationTimeZone());
  const rows = await getDb()
    .select({ total: sql<string>`coalesce(sum(${outdoorSensor.rainDeltaMm}), 0)` })
    .from(outdoorSensor)
    .where(and(gte(outdoorSensor.readTime, formatUtcSql(bounds.start)), lt(outdoorSensor.readTime, formatUtcSql(bounds.end))));
  return num(rows[0]?.total);
}

export async function latestIndoor(channel: number): Promise<IndoorReading | null> {
  await connection();
  const rows = await getDb()
    .select({
      readTime: indoorSensor.readTime,
      channel: indoorSensor.channel,
      batteryOk: indoorSensor.batteryOk,
      temperatureF: indoorSensor.temperatureF,
      humidity: indoorSensor.humidity,
    })
    .from(indoorSensor)
    .where(eq(indoorSensor.channel, channel))
    .orderBy(desc(indoorSensor.readTime))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    at: parseUtcDateTime(row.readTime),
    channel: num(row.channel),
    batteryOk: bitFlag(row.batteryOk),
    temperatureF: num(row.temperatureF),
    humidity: num(row.humidity),
  };
}

export async function indoorWeek(channel: number, now?: Date): Promise<IndoorReading[]> {
  await connection();
  const rows = await getDb()
    .select({
      readTime: indoorSensor.readTime,
      channel: indoorSensor.channel,
      batteryOk: indoorSensor.batteryOk,
      temperatureF: indoorSensor.temperatureF,
      humidity: indoorSensor.humidity,
    })
    .from(indoorSensor)
    .where(and(eq(indoorSensor.channel, channel), gte(indoorSensor.readTime, formatUtcSql(weekStart(now ?? (await stationNow()))))))
    .orderBy(asc(indoorSensor.readTime))
    .limit(5000);
  return rows.map((row) => ({
    at: parseUtcDateTime(row.readTime),
    channel: num(row.channel),
    batteryOk: bitFlag(row.batteryOk),
    temperatureF: num(row.temperatureF),
    humidity: num(row.humidity),
  }));
}

export async function indoorChannels(now?: Date): Promise<number[]> {
  await connection();
  const rows = await getDb()
    .selectDistinct({ channel: indoorSensor.channel })
    .from(indoorSensor)
    .where(gte(indoorSensor.readTime, formatUtcSql(weekStart(now ?? (await stationNow())))));
  return rows.map((row) => num(row.channel)).sort((a, b) => a - b);
}

export async function latestAir(): Promise<AirReading | null> {
  await connection();
  const rows = await getDb()
    .select({
      readTime: aqiSensor.readTime,
      pm1Atmos: aqiSensor.pm1Atmos,
      pm25Atmos: aqiSensor.pm25Atmos,
      pm10Atmos: aqiSensor.pm10Atmos,
    })
    .from(aqiSensor)
    .orderBy(desc(aqiSensor.readTime))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return { at: parseUtcDateTime(row.readTime), pm1: num(row.pm1Atmos), pm25: num(row.pm25Atmos), pm10: num(row.pm10Atmos) };
}

export async function airSince(since: Date): Promise<AirReading[]> {
  await connection();
  const rows = await getDb()
    .select({
      readTime: aqiSensor.readTime,
      pm1Atmos: aqiSensor.pm1Atmos,
      pm25Atmos: aqiSensor.pm25Atmos,
      pm10Atmos: aqiSensor.pm10Atmos,
    })
    .from(aqiSensor)
    .where(gte(aqiSensor.readTime, formatUtcSql(since)))
    .orderBy(asc(aqiSensor.readTime))
    .limit(5000);
  return rows.map((row) => ({
    at: parseUtcDateTime(row.readTime),
    pm1: num(row.pm1Atmos),
    pm25: num(row.pm25Atmos),
    pm10: num(row.pm10Atmos),
  }));
}

export async function airWeek(now?: Date): Promise<AirReading[]> {
  return airSince(weekStart(now ?? (await stationNow())));
}

export async function lightWeek(now?: Date): Promise<LightReading[]> {
  await connection();
  const rows = await getDb()
    .select({
      readTime: lightSensor.readTime,
      lux: lightSensor.lux,
      visible: lightSensor.visible,
      infrared: lightSensor.infrared,
    })
    .from(lightSensor)
    .where(gte(lightSensor.readTime, formatUtcSql(weekStart(now ?? (await stationNow())))))
    .orderBy(asc(lightSensor.readTime))
    .limit(5000);
  return rows.map((row) => ({
    at: parseUtcDateTime(row.readTime),
    lux: num(row.lux),
    visible: num(row.visible),
    infrared: num(row.infrared),
  }));
}

export async function latestPi(): Promise<PiReading | null> {
  await connection();
  const rows = await getDb()
    .select({
      readTime: piMetrics.readTime,
      cpuTempC: piMetrics.cpuTempC,
      memPercent: piMetrics.memPercent,
      memAvailable: piMetrics.memAvailable,
      memUsed: piMetrics.memUsed,
      diskPercent: piMetrics.diskPercent,
      diskAvailable: piMetrics.diskAvailable,
      diskUsed: piMetrics.diskUsed,
    })
    .from(piMetrics)
    .orderBy(desc(piMetrics.readTime))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    at: parseUtcDateTime(row.readTime),
    cpuTempC: num(row.cpuTempC),
    memPercent: num(row.memPercent),
    memAvailable: num(row.memAvailable),
    memUsed: num(row.memUsed),
    diskPercent: num(row.diskPercent),
    diskAvailable: num(row.diskAvailable),
    diskUsed: num(row.diskUsed),
  };
}

export async function latestSdr(): Promise<SdrReading | null> {
  await connection();
  const rows = await getDb()
    .select({
      endTime: sdrMetrics.endTime,
      durationSec: sdrMetrics.durationSec,
      sensorCnt: sdrMetrics.sensorCnt,
    })
    .from(sdrMetrics)
    .orderBy(desc(sdrMetrics.endTime))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return { at: parseUtcDateTime(row.endTime), durationSec: num(row.durationSec), sensorCnt: num(row.sensorCnt) };
}
