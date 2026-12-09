"use client";

import { useState, type PointerEvent } from "react";

import { round } from "@/lib/format";
import { chartScale, scaleText, type ChartScale } from "@/lib/chart-scale";

type Point = { label: string; value: number };

const WIDTH = 640;
const LINE_HEIGHT = 200;
const PAD_X = 8;
const PAD_TOP = 16;
const PAD_BOTTOM = 12;

function lineX(index: number, count: number): number {
  if (count <= 1) return PAD_X;
  return PAD_X + (index / (count - 1)) * (WIDTH - PAD_X * 2);
}

function lineY(value: number, scale: ChartScale): number {
  const span = scale.max - scale.min || 1;
  return LINE_HEIGHT - PAD_BOTTOM - ((value - scale.min) / span) * (LINE_HEIGHT - PAD_TOP - PAD_BOTTOM);
}

function reading(point: Point, unit: string): string {
  return unit ? `${round(point.value)} ${unit}` : round(point.value);
}

function indexOnLine(event: PointerEvent<SVGSVGElement>, count: number): number | null {
  const rect = event.currentTarget.getBoundingClientRect();
  if (rect.width <= 0 || count < 1) return null;
  const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
  const ratio = (x - PAD_X) / (WIDTH - PAD_X * 2);
  const index = Math.round(Math.min(1, Math.max(0, ratio)) * (count - 1));
  return index;
}

export function LineChart({
  label,
  unit,
  points,
  color = "#f0b429",
}: {
  label: string;
  unit: string;
  points: Point[];
  color?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  if (points.length < 2) {
    return (
      <figure className="chart-card">
        <figcaption>{label}</figcaption>
        <p className="when">Not enough history yet.</p>
      </figure>
    );
  }
  const values = points.map((point) => point.value);
  const scale = chartScale(Math.min(...values), Math.max(...values));
  const coords = points.map((point, index) => ({ x: lineX(index, points.length), y: lineY(point.value, scale) }));
  const path = coords.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const current = active == null ? null : points[active];
  const tipLeft = active == null ? 50 : (coords[active].x / WIDTH) * 100;

  function selectAt(event: PointerEvent<SVGSVGElement>) {
    const index = indexOnLine(event, points.length);
    if (index == null) return;
    setActive((previous) => (previous === index ? previous : index));
  }

  return (
    <figure className="chart-card">
      <figcaption>
        {label}
        {unit ? ` · ${unit}` : ""}
      </figcaption>
      <div className="chart-body">
        <div className="chart-scale" aria-hidden="true">
          {scale.ticks.map((tick, index) => (
            <span key={`${tick}-${index}`} style={{ top: `${(lineY(tick, scale) / LINE_HEIGHT) * 100}%` }}>
              {scaleText(tick, scale.step)}
            </span>
          ))}
        </div>
        <div className="chart-plot">
          <svg
            viewBox={`0 0 ${WIDTH} ${LINE_HEIGHT}`}
            role="img"
            aria-label={`${label} from ${points[0]?.label} to ${points.at(-1)?.label}`}
            onPointerDown={selectAt}
            onPointerMove={selectAt}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setActive(null);
            }}
          >
            {scale.ticks.map((tick, index) => {
              const y = lineY(tick, scale);
              return <line key={`${tick}-${index}`} x1={PAD_X} x2={WIDTH - PAD_X} y1={y} y2={y} className="grid-line" />;
            })}
            {active != null ? <line x1={coords[active].x} x2={coords[active].x} y1={PAD_TOP} y2={LINE_HEIGHT - PAD_BOTTOM} className="guide-line" /> : null}
            <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {coords.map((point, index) =>
              index === active ? null : <circle key={index} cx={point.x} cy={point.y} r="2.4" fill={color} />,
            )}
            {active != null ? <circle cx={coords[active].x} cy={coords[active].y} r="6" fill="#e7eef5" stroke={color} strokeWidth="2.5" /> : null}
          </svg>
          {current ? (
            <div className="chart-tip" style={{ left: `${Math.min(84, Math.max(16, tipLeft))}%` }}>
              <strong>{reading(current, unit)}</strong>
              <span>{current.label}</span>
            </div>
          ) : null}
        </div>
      </div>
      <div className="axis">
        <span>{points[0]?.label}</span>
        <span>{points.at(-1)?.label}</span>
      </div>
    </figure>
  );
}

const BAR_HEIGHT = 168;
const BAR_LABEL = 24;
const BAR_TOP = 10;

function barY(value: number, scale: ChartScale): number {
  const span = scale.max - scale.min || 1;
  const bottom = BAR_HEIGHT - BAR_LABEL;
  return bottom - ((value - scale.min) / span) * (bottom - BAR_TOP);
}

export function BarChart({ label, unit, points, color = "#7ec8e3" }: { label: string; unit: string; points: Point[]; color?: string }) {
  const [active, setActive] = useState<number | null>(null);
  if (points.length === 0) {
    return (
      <figure className="chart-card">
        <figcaption>{label}</figcaption>
        <p className="when">Not enough history yet.</p>
      </figure>
    );
  }
  const scale = chartScale(0, Math.max(...points.map((point) => point.value), 0));
  const gap = 8;
  const barWidth = (WIDTH - gap * (points.length + 1)) / Math.max(points.length, 1);
  const bottom = BAR_HEIGHT - BAR_LABEL;
  const current = active == null ? null : points[active];
  const tipLeft = active == null ? 50 : ((gap + active * (barWidth + gap) + barWidth / 2) / WIDTH) * 100;

  function selectAt(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const index = Math.min(points.length - 1, Math.max(0, Math.floor((x / WIDTH) * points.length)));
    setActive((previous) => (previous === index ? previous : index));
  }

  return (
    <figure className="chart-card">
      <figcaption>
        {label}
        {unit ? ` · ${unit}` : ""}
      </figcaption>
      <div className="chart-body">
        <div className="chart-scale" aria-hidden="true">
          {scale.ticks.map((tick, index) => (
            <span key={`${tick}-${index}`} style={{ top: `${(barY(tick, scale) / BAR_HEIGHT) * 100}%` }}>
              {scaleText(tick, scale.step)}
            </span>
          ))}
        </div>
        <div className="chart-plot">
          <svg
            viewBox={`0 0 ${WIDTH} ${BAR_HEIGHT}`}
            role="img"
            aria-label={label}
            onPointerDown={selectAt}
            onPointerMove={selectAt}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setActive(null);
            }}
          >
            {scale.ticks.map((tick, index) => {
              const y = barY(tick, scale);
              return <line key={`${tick}-${index}`} x1="0" x2={WIDTH} y1={y} y2={y} className="grid-line" />;
            })}
            {points.map((point, index) => {
              const y = barY(point.value, scale);
              const height = Math.max(bottom - y, point.value > 0 ? 1 : 0);
              const x = gap + index * (barWidth + gap);
              return (
                <g key={`${point.label}-${index}`}>
                  <rect x={x} y={bottom - height} width={barWidth} height={height} rx="4" fill={color} opacity={active == null || active === index ? 1 : 0.45} />
                  <text x={x + barWidth / 2} y={BAR_HEIGHT - 6} textAnchor="middle" className="bar-label">
                    {point.label}
                  </text>
                </g>
              );
            })}
          </svg>
          {current ? (
            <div className="chart-tip" style={{ left: `${Math.min(84, Math.max(16, tipLeft))}%` }}>
              <strong>{reading(current, unit)}</strong>
              <span>{current.label}</span>
            </div>
          ) : null}
        </div>
      </div>
    </figure>
  );
}
