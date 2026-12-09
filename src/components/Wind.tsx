"use client";

import { useState } from "react";

import { Metric } from "@/components/Metric";
import { chartScale, scaleText } from "@/lib/chart-scale";
import { compassLabel, round } from "@/lib/format";

export function WindDial({ degrees, speed, gust }: { degrees: number; speed: string; gust: string }) {
  const direction = `${compassLabel(degrees)} · ${round(degrees, 0)}°`;
  return (
    <section className="card wind-panel" aria-label="Wind">
      <h2>Wind</h2>
      <div className="dial">
        <svg viewBox="0 0 200 200" role="img" aria-label={`Wind ${compassLabel(degrees)} at ${speed}, gust ${gust}`}>
          <circle cx="100" cy="100" r="78" fill="#121a22" stroke="#314252" />
          <text x="100" y="36" textAnchor="middle" fill="#e7eef5" fontSize="14">N</text>
          <text x="168" y="105" textAnchor="middle" fill="#93a4b5" fontSize="14">E</text>
          <text x="100" y="178" textAnchor="middle" fill="#93a4b5" fontSize="14">S</text>
          <text x="32" y="105" textAnchor="middle" fill="#93a4b5" fontSize="14">W</text>
          <g transform={`rotate(${degrees} 100 100)`}>
            <polygon points="100,34 108,104 100,96 92,104" fill="#f0b429" />
          </g>
          <circle cx="100" cy="100" r="5" fill="#e7eef5" />
        </svg>
      </div>
      <section className="metrics">
        <Metric label="Wind" value={speed} detail={direction} />
        <Metric label="Gust" value={gust} />
      </section>
    </section>
  );
}

const ROSE = 340;
const ROSE_CENTER = 170;
const ROSE_OUTER = 112;

export function WindRose({ bins }: { bins: { label: string; value: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const peak = Math.max(...bins.map((bin) => bin.value), 0);
  const scale = chartScale(0, Math.max(peak, 0.1));
  const rings = scale.ticks.filter((tick) => tick > 0);
  const current = active == null ? null : bins[active];
  return (
    <figure className="chart-card">
      <figcaption>Average wind by direction (m/s)</figcaption>
      <div className="chart-plot">
        <svg className="rose" viewBox={`0 0 ${ROSE} ${ROSE}`} role="img" aria-label="Seven day wind by direction">
          {rings.map((tick) => {
            const radius = (tick / scale.max) * ROSE_OUTER;
            const mark = (-90 + 22.5) * (Math.PI / 180);
            return (
              <g key={tick}>
                <circle cx={ROSE_CENTER} cy={ROSE_CENTER} r={radius} fill="none" className="grid-line" />
                <text
                  x={ROSE_CENTER + Math.cos(mark) * radius}
                  y={ROSE_CENTER + Math.sin(mark) * radius}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#93a4b5"
                  fontSize="12"
                >
                  {scaleText(tick, scale.step)}
                </text>
              </g>
            );
          })}
          {bins.map((bin, index) => {
            const angle = (index * 45 - 90) * (Math.PI / 180);
            const length = scale.max > 0 ? (bin.value / scale.max) * ROSE_OUTER : 0;
            const x = ROSE_CENTER + Math.cos(angle) * length;
            const y = ROSE_CENTER + Math.sin(angle) * length;
            const lx = ROSE_CENTER + Math.cos(angle) * (ROSE_OUTER + 28);
            const ly = ROSE_CENTER + Math.sin(angle) * (ROSE_OUTER + 28);
            const outside = length + 20 < ROSE_OUTER + 10;
            const valueRadius = outside ? length + 18 : Math.max(length - 18, 16);
            const vx = ROSE_CENTER + Math.cos(angle) * valueRadius;
            const vy = ROSE_CENTER + Math.sin(angle) * valueRadius;
            const point = length > 1;
            return (
              <g key={bin.label} onPointerEnter={() => setActive(index)} onPointerLeave={() => setActive((picked) => (picked === index ? null : picked))}>
                <title>{`${bin.label} ${round(bin.value)} m/s`}</title>
                {point ? <line x1={ROSE_CENTER} y1={ROSE_CENTER} x2={x} y2={y} stroke="#7ec8e3" strokeWidth={active === index ? 10 : 7} strokeLinecap="round" /> : null}
                {point ? <circle cx={x} cy={y} r={active === index ? 7 : 5} fill={active === index ? "#e7eef5" : "#7ec8e3"} /> : null}
                <text x={point ? vx : lx} y={point ? vy : ly + 16} textAnchor="middle" dominantBaseline="middle" fill="#e7eef5" fontSize="13">
                  {round(bin.value)}
                </text>
                <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fill="#93a4b5" fontSize="14">
                  {bin.label}
                </text>
                <circle cx={point ? x : lx} cy={point ? y : ly} r="18" fill="transparent" />
              </g>
            );
          })}
        </svg>
        {current ? (
          <div className="chart-tip" style={{ left: "50%", top: "0.35rem" }}>
            <strong>{round(current.value)} m/s</strong>
            <span>{current.label}</span>
          </div>
        ) : null}
      </div>
    </figure>
  );
}
