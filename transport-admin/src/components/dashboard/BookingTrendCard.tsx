"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import DataCard from "@/components/ui/DataCard";
import { cn } from "@/lib/utils";
import type { WeeklyPoint } from "@/types/dashboard";

interface BookingTrendCardProps {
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

function TrendTooltip({
  active,
  payload,
  label,
  metric,
}: TooltipContentProps & { metric: "revenue" | "tickets" }) {
  if (!active || !payload || payload.length === 0) return null;
  const rawVal = Number(payload[0]?.value ?? 0);

  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-bold text-ink">{label}</p>
      <p className="mt-0.5 font-semibold text-accent tabular-nums">
        {metric === "revenue"
          ? `$${rawVal.toLocaleString("en-US")}`
          : `${rawVal.toLocaleString("en-US")} សំបុត្រ`}
      </p>
    </div>
  );
}

export default function BookingTrendCard({ data }: BookingTrendCardProps) {
  const [metric, setMetric] = useState<"revenue" | "tickets">("revenue");
  const isClient = useIsClient();

  const totalMetric = data.reduce(
    (sum, d) => sum + (metric === "revenue" ? d.revenue : d.tickets),
    0
  );

  return (
    <DataCard
      title="ចំណូលប្រចាំសប្តាហ៍"
      subtitle={
        metric === "revenue"
          ? `សរុប $${totalMetric.toLocaleString("en-US")}`
          : `សរុប ${totalMetric.toLocaleString("en-US")} សំបុត្រ`
      }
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
      <div className="h-[200px] w-full min-w-0">
        {!isClient ? (
          <div className="h-full w-full animate-pulse rounded-xl bg-surface/60" />
        ) : (
          <ResponsiveContainer width="100%" height={200} minWidth={0}>
            <AreaChart
              data={data}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="bookingTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e8590c" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#e8590c" stopOpacity={0.02} />
                </linearGradient>
              </defs>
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
                axisLine={false}
                tickLine={false}
                width={52}
                tick={{ fill: "var(--color-muted)", fontSize: 10 }}
                tickFormatter={(val: number) =>
                  metric === "revenue" ? `$${val}` : String(val)
                }
              />
              <Tooltip
                cursor={{
                  stroke: "#e8590c",
                  strokeWidth: 1,
                  strokeDasharray: "3 3",
                }}
                content={(props) => <TrendTooltip {...props} metric={metric} />}
              />
              <Area
                type="monotone"
                dataKey={metric}
                stroke="#e8590c"
                strokeWidth={2.5}
                fill="url(#bookingTrendFill)"
                dot={{ r: 3, fill: "#ffffff", stroke: "#e8590c", strokeWidth: 2 }}
                activeDot={{
                  r: 5,
                  fill: "#e8590c",
                  stroke: "#ffffff",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </DataCard>
  );
}
