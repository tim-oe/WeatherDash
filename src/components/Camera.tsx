"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function PictureNav({ frames }: { frames: { src: string; label: string; alt: string }[] }) {
  const [index, setIndex] = useState(Math.max(frames.length - 1, 0));
  const startX = useRef<number | null>(null);
  const frame = frames[index];

  useEffect(() => {
    for (const neighbor of [frames[index - 1], frames[index + 1]]) {
      if (!neighbor) continue;
      const image = new Image();
      image.src = neighbor.src;
    }
  }, [frames, index]);

  if (!frame) return <p className="when">No pictures for this day.</p>;

  function older() {
    setIndex((current) => Math.max(0, current - 1));
  }

  function newer() {
    setIndex((current) => Math.min(frames.length - 1, current + 1));
  }

  return (
    <div className="picture-nav">
      <figure
        onPointerDown={(event) => {
          startX.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (startX.current == null) return;
          const delta = event.clientX - startX.current;
          startX.current = null;
          if (delta > 48) older();
          else if (delta < -48) newer();
        }}
      >
        {/* Historic stills are local files, not bundled images. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={frame.src} alt={frame.alt} />
        <figcaption>{frame.label}</figcaption>
      </figure>
      <div className="moves">
        <button type="button" onClick={older} disabled={index <= 0}>
          Older
        </button>
        <button type="button" onClick={newer} disabled={index >= frames.length - 1}>
          Newer
        </button>
      </div>
    </div>
  );
}

export function DayField({
  date,
  min,
  max,
  allowed,
  label,
  picture,
  video,
  which,
}: {
  date: string;
  min?: string;
  max: string;
  allowed?: readonly string[];
  label: string;
  picture: string;
  video: string;
  which: "picture" | "video";
}) {
  const router = useRouter();
  return (
    <label className="date-field">
      <span>{label}</span>
      <input
        type="date"
        value={date}
        min={min}
        max={max}
        onChange={(event) => {
          const next = event.target.value;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(next) || next > max || (min != null && next < min)) return;
          if (allowed && !allowed.includes(next)) return;
          const query = new URLSearchParams({
            date: which === "picture" ? next : picture,
            video: which === "video" ? next : video,
          });
          router.push(`/camera?${query}`);
        }}
      />
    </label>
  );
}

export function DayScroller({
  days,
  selected,
  picture,
  video,
  which,
  label,
}: {
  days: { stamp: string; label: string }[];
  selected: string;
  picture: string;
  video: string;
  which: "picture" | "video";
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    const current = root?.querySelector<HTMLElement>("[aria-current='page']");
    if (!root || !current) return;
    root.scrollLeft = current.offsetLeft - root.clientWidth / 2 + current.clientWidth / 2;
  }, [selected]);
  if (days.length === 0) return null;
  return (
    <div className="scroller" ref={ref} aria-label={label}>
      {days.map((day) => {
        const query = new URLSearchParams({
          date: which === "picture" ? day.stamp : picture,
          video: which === "video" ? day.stamp : video,
        });
        return (
          <Link key={day.stamp} href={`/camera?${query}`} aria-current={day.stamp === selected ? "page" : undefined}>
            {day.label}
          </Link>
        );
      })}
    </div>
  );
}
