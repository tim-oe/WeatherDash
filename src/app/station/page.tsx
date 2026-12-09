import { Suspense } from "react";

import { Metric } from "@/components/Metric";
import { DataNote, PanelFallback } from "@/components/Panel";
import { errorMessage, formatBytes, formatDuration, round } from "@/lib/format";
import { latestPi, latestSdr } from "@/lib/queries";
import { getHealth, getJobs, getSpool, getStorage, getSystem } from "@/lib/status";
import { formatStationTime, stationTimeZone } from "@/lib/time";

export const metadata = { title: "Station" };

export default function Page() {
  return (
    <Suspense fallback={<PanelFallback label="Loading station status" />}>
      <StationPanel />
    </Suspense>
  );
}

async function StationPanel() {
  const [health, system, jobs, spool, storage, pi, sdr] = await Promise.all([
    getHealth().then((value) => ({ ok: true as const, value })).catch((error: unknown) => ({ ok: false as const, error })),
    getSystem().then((value) => ({ ok: true as const, value })).catch((error: unknown) => ({ ok: false as const, error })),
    getJobs().then((value) => ({ ok: true as const, value })).catch((error: unknown) => ({ ok: false as const, error })),
    getSpool().then((value) => ({ ok: true as const, value })).catch((error: unknown) => ({ ok: false as const, error })),
    getStorage().then((value) => ({ ok: true as const, value })).catch((error: unknown) => ({ ok: false as const, error })),
    latestPi().catch(() => null),
    latestSdr().catch(() => null),
  ]);
  const timeZone = stationTimeZone();
  return (
    <>
      <section className="hero">
        <p className="kicker">Station</p>
        <h2>{health.ok ? (health.value.database === "online" ? "Database online" : "Database offline") : "Status API unreachable"}</h2>
        <p className="when">{health.ok ? `Process ${health.value.up ? "up" : "down"}` : errorMessage(health.error)}</p>
      </section>
      {system.ok ? (
        <section className="metrics">
          <Metric label="CPU" value={`${round(system.value.cpu_temp_c)}°C`} detail={system.value.uptime} />
          <Metric label="Memory" value={`${round(system.value.mem_percent, 0)}%`} detail={`${formatBytes(system.value.mem_used)} used · ${formatBytes(system.value.mem_available)} free`} />
          <Metric label="Disk" value={`${round(system.value.disk_percent, 0)}%`} detail={`${formatBytes(system.value.disk_used)} used · ${formatBytes(system.value.disk_available)} free`} />
        </section>
      ) : pi ? (
        <section className="card">
          <h2>Last stored metrics</h2>
          <p className="when">{formatStationTime(pi.at, timeZone)}. {errorMessage(system.error)}</p>
          <section className="metrics">
            <Metric label="CPU" value={`${round(pi.cpuTempC)}°C`} />
            <Metric label="Memory" value={`${round(pi.memPercent, 0)}%`} detail={formatBytes(pi.memUsed)} />
            <Metric label="Disk" value={`${round(pi.diskPercent, 0)}%`} detail={formatBytes(pi.diskUsed)} />
          </section>
        </section>
      ) : (
        <DataNote title="System metrics unavailable" detail={errorMessage(system.error)} />
      )}
      <section className="card">
        <h2>NAS</h2>
        {storage.ok ? (
          <p>
            {storage.value.mounted ? `Mounted ${storage.value.fstype ?? ""}`.trim() : "Not an NFS mount"} · {storage.value.folder}
            <br />
            Last push {storage.value.last_push_time ?? "never"}
            {storage.value.last_push_ok == null ? "" : storage.value.last_push_ok ? " · ok" : " · failed"}
          </p>
        ) : (
          <p>{errorMessage(storage.error)}</p>
        )}
      </section>
      <section className="card">
        <h2>Spool</h2>
        {spool.ok ? (
          <p>
            {spool.value.pending} pending · oldest {formatDuration(spool.value.oldest_age_seconds)}
          </p>
        ) : (
          <p>{errorMessage(spool.error)}</p>
        )}
        {sdr ? <p className="when">Last radio cycle {formatStationTime(sdr.at, timeZone)} · {sdr.sensorCnt} sensors · {sdr.durationSec}s</p> : null}
      </section>
      <section className="card">
        <h2>Jobs</h2>
        {jobs.ok ? (
          <table className="rows">
            <thead>
              <tr>
                <th>Job</th>
                <th>Next run</th>
              </tr>
            </thead>
            <tbody>
              {jobs.value.jobs.map((job) => (
                <tr key={job.id}>
                  <td>{job.name}</td>
                  <td>{job.next_run_time ?? "not scheduled"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>{errorMessage(jobs.error)}</p>
        )}
      </section>
    </>
  );
}
