import Link from "next/link";
import { Suspense } from "react";

import { LineChart } from "@/components/Charts";
import { Metric } from "@/components/Metric";
import { DataNote, PanelFallback } from "@/components/Panel";
import { SectionTabs, viewMode } from "@/components/SectionTabs";
import { chartPoints } from "@/lib/chart-points";
import { round, settle } from "@/lib/format";
import { indoorChannels, indoorWeek, latestIndoor } from "@/lib/queries";
import { getSensors } from "@/lib/status";
import { downsample } from "@/lib/series";
import { formatStationTime, stationTimeZone } from "@/lib/time";

export const metadata = { title: "Indoor" };

type IndoorSearch = { channel?: string | string[]; view?: string | string[] };

export default function Page({ searchParams }: { searchParams: Promise<IndoorSearch> }) {
  return (
    <Suspense fallback={<PanelFallback label="Loading indoor sensors" />}>
      <IndoorPanel searchParams={searchParams} />
    </Suspense>
  );
}

function channelHref(channel: number, view: "current" | "week") {
  const query = new URLSearchParams({ channel: String(channel) });
  if (view === "week") query.set("view", "week");
  return `/indoor?${query}`;
}

async function IndoorPanel({ searchParams }: { searchParams: Promise<IndoorSearch> }) {
  const loaded = await settle(async () => {
    const params = await searchParams;
    const requested = Array.isArray(params.channel) ? params.channel[0] : params.channel;
    const view = viewMode(params.view);
    const [channels, sensors] = await Promise.all([
      indoorChannels(),
      getSensors().catch(() => ({ sensors: [] as { name: string; channel: number | null; data_class: string }[] })),
    ]);
    const names = new Map<number, string>();
    for (const sensor of sensors.sensors) {
      if (sensor.data_class === "IndoorData" && sensor.channel != null) names.set(sensor.channel, sensor.name);
    }
    const list = [...new Set<number>([...channels, ...names.keys()])].sort((a, b) => a - b);
    if (list.length === 0) return { empty: true as const };
    const channel = requested && list.includes(Number(requested)) ? Number(requested) : (list[0] as number);
    const timeZone = stationTimeZone();
    if (view === "week") {
      const week = await indoorWeek(channel);
      return {
        empty: false as const,
        view,
        list,
        names,
        channel,
        timeZone,
        temperature: downsample(chartPoints(week.map((row) => ({ at: row.at, value: row.temperatureF }))), 280),
        humidity: downsample(chartPoints(week.map((row) => ({ at: row.at, value: row.humidity }))), 280),
      };
    }
    const latest = await latestIndoor(channel);
    return { empty: false as const, view, list, names, channel, timeZone, latest };
  });
  if (!loaded.ok) return <DataNote title="Indoor data unavailable" detail={loaded.message} />;
  if (loaded.value.empty) return <DataNote title="No indoor sensors" detail="No indoor rows or sensor list are available." />;
  const { view, list, names, channel, timeZone } = loaded.value;
  return (
    <>
      <SectionTabs base="/indoor" view={view} extra={{ channel: String(channel) }} />
      <section className="hero">
        <p className="kicker">Inside</p>
        <h2>{names.get(channel) ?? `Channel ${channel}`}</h2>
        <div className="chips">
          {list.map((item) => (
            <Link key={item} href={channelHref(item, view)} aria-current={item === channel ? "page" : undefined}>
              {names.get(item) ?? `Channel ${item}`}
            </Link>
          ))}
        </div>
      </section>
      {view === "week" && loaded.value.view === "week" ? (
        <>
          <LineChart label="Temperature" unit="°F" points={loaded.value.temperature} />
          <LineChart label="Humidity" unit="%" color="#7ec8e3" points={loaded.value.humidity} />
        </>
      ) : loaded.value.view === "current" && loaded.value.latest ? (
        <section className="metrics">
          <Metric label="Temperature" value={`${round(loaded.value.latest.temperatureF)}°F`} detail={formatStationTime(loaded.value.latest.at, timeZone)} />
          <Metric label="Humidity" value={`${round(loaded.value.latest.humidity, 0)}%`} detail={loaded.value.latest.batteryOk ? "battery ok" : "battery low"} />
        </section>
      ) : (
        <DataNote title="No reading" detail="This channel has no stored row." />
      )}
    </>
  );
}
