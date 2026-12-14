"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import DataCard from "@/components/ui/DataCard";
import type { WeeklyPoint } from "@/types/dashboard";

interface WeeklyChartProps {
  data: WeeklyPoint[];
}

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function WeeklyTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;

  const revenueEntry = payload.find((p) => p.dataKey === "revenue");
  const ticketsEntry = payload.find((p) => p.dataKey === "tickets");

  return (
    <div className="space-y-1 rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-bold text-ink">{label}</p>
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 text-muted">
          <span className="h-2 w-2 rounded-full bg-blue-500" />
          ចំណូល
        </span>
        <span className="font-bold text-ink tabular-nums">
          ${Number(revenueEntry?.value ?? 0).toLocaleString("en-US")}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 text-muted">
          <span className="h-2 w-2 rounded-full bg-accent" />
          សំបុត្រ
        </span>
        <span className="font-bold text-accent tabular-nums">
          {Number(ticketsEntry?.value ?? 0).toLocaleString("en-US")} សំបុត្រ
        </span>
      </div>
    </div>
  );
}

export default function WeeklyChart({ data }: WeeklyChartProps) {
  const isClient = useIsClient();

  return (
    <DataCard
      title="ការកក់ និងចំណូល"
      headerRight={
        <div className="flex items-center gap-3 text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            ចំណូល
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            សំបុត្រ
          </span>
        </div>
      }
      bodyClassName="p-5"
    >
      <div className="h-[200px] w-full min-w-0">
        {!isClient ? (
          <div className="h-full w-full animate-pulse rounded-xl bg-surface/60" />
        ) : (
          <ResponsiveContainer width="100%" height={200} minWidth={0}>
            <BarChart
              data={data}
              margin={{ top: 8, right: 4, left: -14, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid
                vertical={false}
                stroke="var(--color-line)"
                strokeDasharray="3 4"
              />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--color-muted)", fontSize: 11 }}
                dy={6}
              />
              <YAxis
                yAxisId="revenue"
                axisLine={false}
                tickLine={false}
                width={50}
                tick={{ fill: "var(--color-muted)", fontSize: 10 }}
                tickFormatter={(val: number) => `$${val}`}
              />
              <YAxis
                yAxisId="tickets"
                orientation="right"
                hide
                domain={[0, "dataMax"]}
              />
              <Tooltip
                cursor={{ fill: "var(--color-surface)", opacity: 0.6 }}
                content={WeeklyTooltip}
              />
              <Bar
                yAxisId="revenue"
                dataKey="revenue"
                name="ចំណូល"
                fill="#3b82f6"
                radius={[6, 6, 0, 0]}
                maxBarSize={22}
              />
              <Bar
                yAxisId="tickets"
                dataKey="tickets"
                name="សំបុត្រ"
                fill="#e8590c"
                radius={[6, 6, 0, 0]}
                maxBarSize={22}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </DataCard>
  );
}
