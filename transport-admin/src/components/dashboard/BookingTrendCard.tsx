"use client";

import { useState } from "react";
import DataCard from "@/components/ui/DataCard";
import { cn } from "@/lib/utils";
import type { WeeklyPoint } from "@/types/dashboard";

interface BookingTrendCardProps {
  data: WeeklyPoint[];
}

export default function BookingTrendCard({ data }: BookingTrendCardProps) {
  const [metric, setMetric] = useState<"revenue" | "tickets">("revenue");

  const values = data.map((d) => (metric === "revenue" ? d.revenue : d.tickets));
  const maxVal = Math.max(metric === "revenue" ? 100 : 10, ...values);
  const lastVal = values[values.length - 1] ?? 0;

  const width = 460;
  const height = 170;
  const padX = 18;
  const padY = 16;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = data.map((d, idx) => {
    const val = metric === "revenue" ? d.revenue : d.tickets;
    const x =
      data.length <= 1
        ? padX + plotW / 2
        : padX + (idx / (data.length - 1)) * plotW;
    const y = padY + plotH - (val / maxVal) * plotH;
    return { x, y, val, day: d.day };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath =
    points.length > 0
      ? `M ${points[0].x},${padY + plotH} L ${points
          .map((p) => `${p.x},${p.y}`)
          .join(" L ")} L ${points[points.length - 1].x},${padY + plotH} Z`
      : "";

  const ticks = [maxVal, Math.round(maxVal * 0.66), Math.round(maxVal * 0.33), 0];
  const lastPt = points[points.length - 1];

  return (
    <DataCard
      title="ចំណូលប្រចាំសប្តាហ៍"
      headerRight={
        <div className="inline-flex rounded-lg bg-surface p-0.5">
          {(
            [
              { id: "revenue", label: "ចំណូល" },
              { id: "tickets", label: "សំបុត្រ" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMetric(t.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-semibold transition",
                metric === t.id
                  ? "bg-accent text-white shadow-sm"
                  : "text-muted hover:text-ink"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      }
      bodyClassName="p-5"
    >
      <div className="flex gap-3">
        {/* Y-axis labels */}
        <div className="flex h-[170px] flex-col justify-between py-2 text-[10px] text-muted tabular-nums">
          {ticks.map((t, i) => (
            <span key={i}>
              {metric === "revenue" ? `$${t.toLocaleString("en-US")}` : t}
            </span>
          ))}
        </div>

        {/* SVG trend chart */}
        <div className="relative flex-1 overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[170px] w-full overflow-visible"
            role="img"
            aria-label="Weekly trend chart"
          >
            <defs>
              <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e8590c" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#e8590c" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {[0, 0.33, 0.66, 1].map((ratio, idx) => {
              const y = padY + plotH * ratio;
              return (
                <line
                  key={idx}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-line"
                  strokeDasharray="3 4"
                  strokeWidth="1"
                />
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#trendFill)" />}

            {polyline && (
              <polyline
                fill="none"
                stroke="#e8590c"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polyline}
              />
            )}

            {points.map((p, idx) => (
              <circle
                key={p.day}
                cx={p.x}
                cy={p.y}
                r={idx === points.length - 1 ? 4.5 : 3}
                className="fill-white stroke-accent"
                strokeWidth="2"
              />
            ))}
          </svg>

          {lastPt && (
            <div className="pointer-events-none absolute right-2 top-2 rounded-lg border border-line bg-surface/90 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm tabular-nums">
              {metric === "revenue"
                ? `$${lastVal.toLocaleString("en-US")}`
                : `${lastVal} សំបុត្រ`}
            </div>
          )}
        </div>
      </div>

      {/* X-axis days */}
      <div className="mt-2 flex justify-between pl-9 pr-2 text-[11px] text-muted">
        {data.map((d) => (
          <span key={d.day} className="font-medium">
            {d.day}
          </span>
        ))}
      </div>
    </DataCard>
  );
}
