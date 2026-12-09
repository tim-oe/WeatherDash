# WeatherDash

Mobile dashboard for the weather station. It runs on tec-desktop, reads MariaDB, serves pictures and timelapses from the NAS, and calls the status API on the Pi. WeatherWatch stays the collector and that API.

## Screens

- **Outdoor** — current conditions and air quality, plus a week tab for seven-day history
- **Indoor** — each indoor channel, with current and week tabs
- **Camera** — a day's stills in a sideways strip, a calendar, and that day's timelapse
- **Station** — live CPU, memory, disk, jobs, spool, and NAS state

Times and "today" use `STATION_TZ` (America/Chicago). Database timestamps are UTC.

## Run

```bash
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:3000. The status token is used only by the server.

```bash
docker compose up --build
```

The compose file mounts `MEDIA_HOST_PATH` read-only at `/mnt/weather`.

## Data

WeatherWatch owns the schema. This app does not migrate. `src/lib/schema.ts` matches the current tables; `npm run db:pull` introspects a live database into that file when you want to refresh it.

The status client in `src/lib/status-schema.ts` expects:

- `GET /api/health` — `{ up, database: "online" | "offline" }`
- `GET /api/system` — CPU temperature, memory, disk, and `uptime`
- `GET /api/jobs` — `{ jobs: [{ id, name, next_run_time }] }`
- `GET /api/spool` — `{ pending, oldest_age_seconds, segments }`
- `GET /api/storage` — `{ folder, mounted, fstype, last_push_time, last_push_ok }`
- `GET /api/sensors` — `{ sensors: [{ name, channel, data_class }] }`

Each request sends `Authorization: Bearer $STATUS_API_TOKEN`.

Pictures and videos follow the station layout: `pix/current.jpg`, dated stills in `pix/`, `pix/YYYY/`, or `pix/YYYY/MM/` named `YYYY-MM-DD-HH-MM-SS.jpg`, and `vid/YYYY/YYYY-MM-DD.mp4`.

## Checks

```bash
npm test
npm run build
```
