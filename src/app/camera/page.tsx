import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";

import { connection } from "next/server";
import { Suspense } from "react";

import { DayField, DayScroller, PictureNav } from "@/components/Camera";
import { PanelFallback } from "@/components/Panel";
import { errorMessage } from "@/lib/format";
import { archivedPictureDates, currentImageFile, loosePictureDates, mediaRoot, pictureClock, picturesOnDate, readablePictureIds, videoDates, videoFile } from "@/lib/media";
import { stationNow } from "@/lib/queries";
import { stationDateStamp, stationTimeZone } from "@/lib/time";

export const metadata = { title: "Camera" };

type CameraSearch = { date?: string | string[]; video?: string | string[] };

export default function Page({ searchParams }: { searchParams: Promise<CameraSearch> }) {
  return (
    <Suspense fallback={<PanelFallback label="Loading the camera" />}>
      <CameraPanel searchParams={searchParams} />
    </Suspense>
  );
}

function calendarDate(value: string | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return value;
}

function dayLabel(stamp: string, withYear = false): string {
  const [year, month, day] = stamp.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: withYear ? "numeric" : undefined, timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)));
}

async function CameraPanel({ searchParams }: { searchParams: Promise<CameraSearch> }) {
  await connection();
  const params = await searchParams;
  const requested = calendarDate(first(params.date));
  const requestedVideo = calendarDate(first(params.video));
  const timeZone = stationTimeZone();
  const now = await stationNow();
  const today = stationDateStamp(now, timeZone);
  let mediaError = "";
  let imageVersion = 0;
  let pictures: string[] = [];
  let days: { stamp: string; label: string }[] = [];
  let videoDays: { stamp: string; label: string }[] = [];
  let hasVideo = false;
  let selected = requested ?? today;
  let pictureDay = selected;
  let videoDate = "";
  let oldestVideo = "";
  try {
    const root = mediaRoot();
    const loose = await loosePictureDates(root);
    selected = requested ?? (loose.includes(today) ? today : loose.at(-1) ?? today);
    pictureDay = selected;
    const availableVideos = (await videoDates(root)).filter((stamp) => stamp < today);
    oldestVideo = availableVideos[0] ?? "";
    const newestVideo = availableVideos.at(-1) ?? "";
    if (requestedVideo && availableVideos.includes(requestedVideo)) videoDate = requestedVideo;
    else if (!requestedVideo && selected < today && availableVideos.includes(selected)) videoDate = selected;
    else videoDate = newestVideo;
    videoDays = availableVideos.map((stamp) => ({ stamp, label: dayLabel(stamp, true) }));
    pictures = await readablePictureIds(root, await picturesOnDate(root, selected));
    if (pictures.length === 0) {
      const earlier = loose.filter((stamp) => stamp < selected).reverse();
      for (const stamp of earlier) {
        const ids = await readablePictureIds(root, await picturesOnDate(root, stamp));
        if (ids.length === 0) continue;
        pictures = ids;
        pictureDay = stamp;
        break;
      }
    }
    const [year, month] = selected.split("-");
    const stamps = loose.includes(selected) ? loose : await archivedPictureDates(root, year, month);
    const listed = stamps.includes(selected) ? stamps : [...stamps, selected].sort();
    days = listed.map((stamp) => ({ stamp, label: dayLabel(stamp) }));
    try {
      imageVersion = Math.floor((await stat(currentImageFile(root))).mtimeMs / 1000);
    } catch {
      imageVersion = 0;
    }
    hasVideo = videoDate !== "" && existsSync(videoFile(root, videoDate));
  } catch (error) {
    mediaError = errorMessage(error);
  }
  const frames = pictures.map((id) => ({
    src: `/media/picture/${id}`,
    label: pictureDay === selected ? pictureClock(id) : `${dayLabel(pictureDay)} ${pictureClock(id)}`,
    alt: `Station camera at ${pictureClock(id)} on ${dayLabel(pictureDay)}`,
  }));
  if (selected === today && imageVersion > 0) {
    frames.push({ src: `/media/current?v=${imageVersion}`, label: "Now", alt: "Latest picture from the station camera" });
  }
  return (
    <>
      <section className="hero">
        <p className="kicker">Camera</p>
        <h2>{dayLabel(selected)}</h2>
        <p className="when">Older steps back through the day. Newer steps forward.</p>
      </section>
      {mediaError ? <p>{mediaError}</p> : null}
      <PictureNav key={`${selected}:${pictureDay}`} frames={frames} />
      <DayField label="Picture date" date={selected} max={today} picture={selected} video={videoDate} which="picture" />
      <DayScroller days={days} selected={selected} picture={selected} video={videoDate} which="picture" label="Picture days" />
      <section className="card">
        <h2>Timelapse</h2>
        {videoDate ? (
          <DayField
            label="Video date"
            date={videoDate}
            min={oldestVideo}
            max={videoDays.at(-1)?.stamp ?? videoDate}
            allowed={videoDays.map((day) => day.stamp)}
            picture={selected}
            video={videoDate}
            which="video"
          />
        ) : null}
        <DayScroller days={videoDays} selected={videoDate} picture={selected} video={videoDate} which="video" label="Video days" />
        {hasVideo ? <video className="player" controls playsInline preload="metadata" src={`/media/video/${videoDate}`} /> : <p className="when">No timelapse for this day.</p>}
      </section>
    </>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
