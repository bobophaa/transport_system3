"use client";

import { useSyncExternalStore } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
} from "recharts";
import DataCard from "@/components/ui/DataCard";

interface FleetDonutCardProps {
  available: number;
  onTrip: number;
  maintenance: number;
  totalSeats: number;
}

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function FleetTooltip({ active, payload }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  if (!item || item.name === "empty") return null;

  return (
    <div className="rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs shadow-lg">
      <span className="font-semibold text-ink">{item.name}: </span>
      <span className="font-bold text-accent tabular-nums">
        {Number(item.value ?? 0)} គ្រឿង
      </span>
    </div>
  );
}

export default function FleetDonutCard({
  available,
  onTrip,
  maintenance,
  totalSeats,
}: FleetDonutCardProps) {
  const isClient = useIsClient();
  const total = available + onTrip + maintenance;

  const segments = [
    { label: "ទំនេរ", value: available, color: "#10b981" },
    { label: "កំពុងធ្វើដំណើរ", value: onTrip, color: "#e8590c" },
    { label: "កំពុងជួសជុល", value: maintenance, color: "#f59e0b" },
  ];

  const chartData =
    total > 0
      ? segments.filter((s) => s.value > 0)
      : [{ label: "empty", value: 1, color: "var(--color-line)" }];

  return (
    <DataCard
      title="ស្ថានភាពរថយន្ត"
      bodyClassName="flex h-full flex-col justify-between p-5"
    >
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-around">
        {/* Recharts Donut */}
        <div className="relative h-36 w-36 shrink-0">
          {!isClient ? (
            <div className="h-full w-full animate-pulse rounded-full bg-surface/60" />
          ) : (
            <ResponsiveContainer width="100%" height={144} minWidth={0}>
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={58}
                  paddingAngle={total > 0 ? 3 : 0}
                  cornerRadius={total > 0 ? 4 : 0}
                  stroke="none"
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.label} fill={entry.color} />
                  ))}
                </Pie>
                {total > 0 && <Tooltip content={FleetTooltip} />}
              </PieChart>
            </ResponsiveContainer>
          )}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-bold text-ink tabular-nums">
              {total}
            </span>
            <span className="text-[10px] text-muted">យានជំនិះ</span>
          </div>
        </div>

        {/* Legend */}
        <ul className="w-full space-y-2 sm:w-auto">
          {segments.map((seg) => (
            <li
              key={seg.label}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <span className="flex items-center gap-2 text-muted">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                {seg.label}
              </span>
              <span className="font-bold text-ink tabular-nums">
                {seg.value}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom 2-column strip */}
      <div className="mt-5 grid grid-cols-2 divide-x divide-line rounded-xl border border-line bg-surface/50 py-2.5 text-center">
        <div>
          <span className="text-[11px] text-muted">សកម្មសរុប</span>
          <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
            {available + onTrip} គ្រឿង
          </p>
        </div>
        <div>
          <span className="text-[11px] text-muted">ចំណុះកៅអី</span>
          <p className="mt-0.5 text-sm font-bold text-accent tabular-nums">
            {totalSeats.toLocaleString("en-US")}
          </p>
        </div>
      </div>
    </DataCard>
  );
}
