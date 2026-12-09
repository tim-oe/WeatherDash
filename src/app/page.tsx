import { Suspense } from "react";

import { BarChart, LineChart } from "@/components/Charts";
import { Metric } from "@/components/Metric";
import { DataNote, PanelFallback } from "@/components/Panel";
import { SectionTabs, viewMode } from "@/components/SectionTabs";
import { WindDial, WindRose } from "@/components/Wind";
import { chartPoints } from "@/lib/chart-points";
import { hpaToInHg, mmToInches, msToMph, pm25Category, round, settle } from "@/lib/format";
import { airWeek, latestAir, latestOutdoor, lightWeek, outdoorWeek, rainfallToday, stationNow } from "@/lib/queries";
import { dailyRain, downsample, windBins } from "@/lib/series";
import { formatStationTime, stationDateStamp, stationDays, stationTimeZone } from "@/lib/time";

type OutdoorSearch = { view?: string | string[] };

export default function Page({ searchParams }: { searchParams: Promise<OutdoorSearch> }) {
  return (
    <Suspense fallback={<PanelFallback label="Loading outdoor conditions" />}>
      <Outdoor searchParams={searchParams} />
    </Suspense>
  );
}

async function Outdoor({ searchParams }: { searchParams: Promise<OutdoorSearch> }) {
  const params = await searchParams;
  const view = viewMode(params.view);
  return (
    <>
      <SectionTabs base="/" view={view} />
      {view === "week" ? <WeekPanel /> : <NowPanel />}
    </>
  );
}

async function NowPanel() {
  const loaded = await settle(async () => {
    const now = await stationNow();
    const [reading, rainMm, air] = await Promise.all([latestOutdoor(), rainfallToday(now), latestAir()]);
    const timeZone = stationTimeZone();
    return {
      reading,
      rainMm,
      timeZone,
      air,
      airWhen: air ? formatStationTime(air.at, timeZone) : "",
    };
  });
  if (!loaded.ok) return <DataNote title="Outdoor data unavailable" detail={loaded.message} />;
  const { reading, rainMm, timeZone, air, airWhen } = loaded.value;
  if (!reading && !air) return <DataNote title="No outdoor reading" detail="The station has not stored a row yet." />;
  return (
    <>
      {reading ? (
        <>
          <section className="lead-metrics" aria-label="Temperature, humidity, and pressure">
            <Metric label="Temperature" value={`${round(reading.temperatureF)}°F`} detail={`${formatStationTime(reading.at, timeZone)}${reading.batteryOk ? "" : " · battery low"}`} />
            <Metric label="Humidity" value={`${round(reading.humidity, 0)}%`} />
            <Metric label="Pressure" value={`${round(reading.pressure, 0)} hPa`} detail={`${round(hpaToInHg(reading.pressure), 2)} inHg`} />
          </section>
          <section className="metrics" aria-label="Rain and light">
            <Metric label="Rain today" value={`${round(mmToInches(rainMm), 2)} in`} detail={`${round(rainMm)} mm`} />
            <Metric label="UV" value={round(reading.uv)} detail={`${round(reading.lux, 0)} lux`} />
          </section>
        </>
      ) : (
        <DataNote title="No outdoor reading" detail="The station has not stored a row yet." />
      )}
      {air ? (
        <>
          <section className="hero">
            <p className="kicker">Air</p>
            <h2>{pm25Category(air.pm25)}</h2>
            <p className="when">{airWhen} · atmospheric µg/m³</p>
          </section>
          <section className="metrics" aria-label="Air quality">
            <Metric label="PM1.0" value={round(air.pm1, 0)} />
            <Metric label="PM2.5" value={round(air.pm25, 0)} detail={pm25Category(air.pm25)} />
            <Metric label="PM10" value={round(air.pm10, 0)} />
          </section>
        </>
      ) : null}
      {reading ? <WindDial degrees={reading.windDirDeg} speed={`${round(msToMph(reading.windAvgMs), 0)} mph`} gust={`${round(msToMph(reading.windMaxMs), 0)} mph`} /> : null}
    </>
  );
}

async function WeekPanel() {
  const loaded = await settle(async () => {
    const now = await stationNow();
    const timeZone = stationTimeZone();
    const [outdoor, light, air] = await Promise.all([outdoorWeek(now), lightWeek(now), airWeek(now)]);
    const days = stationDays(now, timeZone, 8);
    return {
      outdoor,
      light,
      rain: dailyRain(
        outdoor.map((row) => ({ day: stationDateStamp(row.at, timeZone), rainDeltaMm: row.rainDeltaMm })),
        days,
      ),
      temperature: downsample(chartPoints(outdoor.map((row) => ({ at: row.at, value: row.temperatureF }))), 280),
      humidity: downsample(chartPoints(outdoor.map((row) => ({ at: row.at, value: row.humidity }))), 280),
      pressure: downsample(chartPoints(outdoor.map((row) => ({ at: row.at, value: row.pressure }))), 280),
      uv: downsample(chartPoints(outdoor.map((row) => ({ at: row.at, value: row.uv }))), 280),
      lux: downsample(chartPoints(light.map((row) => ({ at: row.at, value: row.lux }))), 280),
      visible: downsample(chartPoints(light.map((row) => ({ at: row.at, value: row.visible }))), 280),
      infrared: downsample(chartPoints(light.map((row) => ({ at: row.at, value: row.infrared }))), 280),
      pm1: downsample(chartPoints(air.map((row) => ({ at: row.at, value: row.pm1 }))), 280),
      pm25: downsample(chartPoints(air.map((row) => ({ at: row.at, value: row.pm25 }))), 280),
      pm10: downsample(chartPoints(air.map((row) => ({ at: row.at, value: row.pm10 }))), 280),
      airCount: air.length,
    };
  });
  if (!loaded.ok) return <DataNote title="History unavailable" detail={loaded.message} />;
  const { outdoor, light, rain, temperature, humidity, pressure, uv, lux, visible, infrared, pm1, pm25, pm10, airCount } = loaded.value;
  if (outdoor.length === 0 && airCount === 0) return <DataNote title="No week of readings" detail="Nothing has been stored in the last seven station days." />;
  return (
    <>
      <section className="hero">
        <p className="kicker">Seven days</p>
        <h2>History follows the station clock</h2>
      </section>
      {outdoor.length > 0 ? (
        <>
          <BarChart label="Rain by day" unit="mm" points={rain} />
          <LineChart label="Temperature" unit="°F" points={temperature} />
          <LineChart label="Humidity" unit="%" points={humidity} color="#7ec8e3" />
          <LineChart label="Pressure" unit="hPa" points={pressure} color="#c9b6f2" />
          <LineChart label="UV index" unit="" points={uv} color="#f0b429" />
          <WindRose bins={windBins(outdoor)} />
        </>
      ) : null}
      {light.length > 1 ? (
        <>
          <LineChart label="Brightness" unit="lux" points={lux} color="#f4e2a8" />
          <LineChart label="Visible" unit="counts" points={visible} color="#9ad7c2" />
          <LineChart label="Infrared" unit="counts" points={infrared} color="#e09b7a" />
        </>
      ) : null}
      {airCount > 1 ? (
        <>
          <LineChart label="PM1.0" unit="µg/m³" points={pm1} color="#c9b6f2" />
          <LineChart label="PM2.5" unit="µg/m³" points={pm25} />
          <LineChart label="PM10" unit="µg/m³" points={pm10} color="#7ec8e3" />
        </>
      ) : null}
    </>
  );
}
