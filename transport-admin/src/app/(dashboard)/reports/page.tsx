"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart2,
  DollarSign,
  Users,
  RefreshCw,
  Loader2,
  Route as RouteIcon,
  Ticket,
} from "lucide-react";
import PageTopBar from "@/components/ui/PageTopBar";
import KpiGrid, { type KpiItem } from "@/components/ui/KpiGrid";
import DataCard from "@/components/ui/DataCard";
import TablePagination, { paginateItems } from "@/components/ui/TablePagination";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { ui } from "@/components/ui/uiClasses";
import BookingTrendCard from "@/components/dashboard/BookingTrendCard";
import WeeklyChart from "@/components/dashboard/WeeklyChart";
import type { WeeklyPoint } from "@/types/dashboard";
import { getBookings } from "@/services/bookings";
import { getLocations } from "@/services/locations";
import { getPassengers } from "@/services/passengers";
import { getRoutes } from "@/services/routes";
import { getTrips } from "@/services/trips";
import { getApiErrorMessage } from "@/services/api";
import { buildLocationMap, formatRouteLabel } from "@/lib/format";
import type { ApiBooking, ApiLocation, ApiRoute, ApiTrip } from "@/types/api";

export default function ReportsPage() {
  const [bookings, setBookings] = useState<ApiBooking[]>([]);
  const [routes, setRoutes] = useState<ApiRoute[]>([]);
  const [locations, setLocations] = useState<ApiLocation[]>([]);
  const [trips, setTrips] = useState<ApiTrip[]>([]);
  const [passengerTotal, setPassengerTotal] = useState(0);
  const [bookingTotal, setBookingTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const [bRes, rRes, locsRes, tRes, pRes] = await Promise.allSettled([
      getBookings({ page: 1, per_page: 100 }),
      getRoutes({ page: 1, per_page: 100 }),
      getLocations(),
      getTrips({ page: 1, per_page: 100 }),
      getPassengers({ page: 1, per_page: 1 }),
    ]);

    const errors: string[] = [];

    if (bRes.status === "fulfilled") {
      setBookings(bRes.value.data);
      setBookingTotal(bRes.value.meta?.total ?? bRes.value.data.length);
    } else {
      errors.push(`Bookings: ${getApiErrorMessage(bRes.reason)}`);
    }
    if (rRes.status === "fulfilled") {
      setRoutes(rRes.value.data);
    } else {
      errors.push(`Routes: ${getApiErrorMessage(rRes.reason)}`);
    }
    if (locsRes.status === "fulfilled") {
      setLocations(locsRes.value);
    }
    if (tRes.status === "fulfilled") {
      setTrips(tRes.value.data);
    } else {
      errors.push(`Trips: ${getApiErrorMessage(tRes.reason)}`);
    }
    if (pRes.status === "fulfilled") {
      setPassengerTotal(pRes.value.meta?.total ?? pRes.value.data.length);
    } else {
      errors.push(`Passengers: ${getApiErrorMessage(pRes.reason)}`);
    }

    if (errors.length > 0) setError(errors.join(" · "));
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const locMap = useMemo(() => buildLocationMap(locations), [locations]);

  const totalRevenue = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.booking_status !== "cancelled" && b.booking_status !== "expired"
        )
        .reduce((s, b) => s + (b.total_amount || 0), 0),
    [bookings]
  );

  const routeBreakdown = useMemo(() => {
    const tripToRoute: Record<number, number> = {};
    for (const t of trips) tripToRoute[t.trip_id] = t.route_id;

    const counts: Record<number, { revenue: number; count: number }> = {};
    for (const b of bookings) {
      const rId = tripToRoute[b.trip_id];
      if (!rId) continue;
      if (!counts[rId]) counts[rId] = { revenue: 0, count: 0 };
      counts[rId].count += 1;
      if (b.booking_status !== "cancelled" && b.booking_status !== "expired") {
        counts[rId].revenue += b.total_amount || 0;
      }
    }

    return routes.map((r) => ({
      route: formatRouteLabel(r, locMap),
      revenue: counts[r.route_id]?.revenue ?? 0,
      bookings: counts[r.route_id]?.count ?? 0,
      status: r.status,
    }));
  }, [routes, trips, bookings, locMap]);

  const { pagedItems: pagedRouteBreakdown, safePage, totalPages } = useMemo(
    () => paginateItems(routeBreakdown, page, pageSize),
    [routeBreakdown, page, pageSize]
  );

  const statusBreakdown = useMemo(() => {
    const counts = {
      confirmed: bookings.filter((b) => b.booking_status === "confirmed").length,
      pending: bookings.filter((b) => b.booking_status === "pending").length,
      completed: bookings.filter((b) => b.booking_status === "completed").length,
      cancelled: bookings.filter((b) => b.booking_status === "cancelled").length,
    };
    const total = Math.max(1, bookings.length);
    return [
      { label: "បានបញ្ជាក់", count: counts.confirmed, pct: Math.round((counts.confirmed / total) * 100), color: "bg-emerald-500" },
      { label: "កំពុងរង់ចាំ", count: counts.pending, pct: Math.round((counts.pending / total) * 100), color: "bg-amber-500" },
      { label: "បានបញ្ចប់", count: counts.completed, pct: Math.round((counts.completed / total) * 100), color: "bg-blue-500" },
      { label: "បានបោះបង់", count: counts.cancelled, pct: Math.round((counts.cancelled / total) * 100), color: "bg-red-500" },
    ];
  }, [bookings]);

  const maxRevenue = Math.max(1, ...routeBreakdown.map((r) => r.revenue));

  const weeklyData: WeeklyPoint[] = useMemo(() => {
    const KHMER_DAYS = ["អាទិត្យ", "ច័ន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"];
    const byDay: Record<string, { revenue: number; tickets: number }> = {};
    for (const b of bookings) {
      const d = new Date(b.booking_date);
      const day = Number.isNaN(d.getTime()) ? "ផ្សេងៗ" : KHMER_DAYS[d.getDay()];
      if (!byDay[day]) byDay[day] = { revenue: 0, tickets: 0 };
      byDay[day].tickets += 1;
      if (b.booking_status !== "cancelled") byDay[day].revenue += b.total_amount || 0;
    }
    return KHMER_DAYS.slice(1, 6).map((day) => ({
      day,
      revenue: byDay[day]?.revenue ?? 0,
      tickets: byDay[day]?.tickets ?? 0,
    }));
  }, [bookings]);

  const kpiItems: KpiItem[] = [
    {
      id: "revenue",
      label: "ចំណូលសរុប",
      value: `$${totalRevenue.toLocaleString("en-US")}`,
      note: "ពីការកក់សកម្ម",
      icon: DollarSign,
      tone: "accent",
      featured: true,
    },
    {
      id: "bookings",
      label: "ការកក់សរុប",
      value: bookingTotal.toLocaleString("en-US"),
      note: "កំណត់ត្រាសរុប",
      icon: Ticket,
      tone: "blue",
    },
    {
      id: "passengers",
      label: "អ្នកដំណើរសរុប",
      value: passengerTotal.toLocaleString("en-US"),
      note: "គណនីចុះឈ្មោះ",
      icon: Users,
      tone: "violet",
    },
    {
      id: "routes",
      label: "ផ្លូវដឹកជញ្ជូន",
      value: routes.length.toLocaleString("en-US"),
      note: `${trips.length} ជើងដំណើរ`,
      icon: RouteIcon,
      tone: "emerald",
    },
  ];

  return (
    <div className={ui.page}>
      <PageTopBar
        icon={BarChart2}
        title="របាយការណ៍ និងការវិភាគចំណូល"
        description="តាមដានចំណូលសរុប ចំនួនការកក់ និងប្រសិទ្ធភាពតាមផ្លូវធ្វើដំណើរនីមួយៗ។"
        actions={
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className={ui.secondaryBtn}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            ផ្ទុកឡើងវិញ
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={loadData} />

      <KpiGrid items={kpiItems} loading={loading && bookings.length === 0} />

      {loading ? (
        <DataCard bodyClassName="flex items-center justify-center gap-2 py-20 text-xs text-muted">
          <Loader2 className="h-5 w-5 animate-spin text-accent" />
          កំពុងទាញយករបាយការណ៍...
        </DataCard>
      ) : (
        <>
          <section className="grid min-w-0 gap-4 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <BookingTrendCard data={weeklyData} />
            </div>
            <div className="min-w-0 lg:col-span-5">
              <WeeklyChart data={weeklyData} />
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <DataCard
              title="ចំណូលតាមផ្លូវធ្វើដំណើរ"
              subtitle="ប្រៀបធៀបការកក់ និងចំណូលតាមផ្លូវនីមួយៗ"
              footer={
                <TablePagination
                  page={safePage}
                  totalPages={totalPages}
                  totalItems={routeBreakdown.length}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                  }}
                  itemLabel="ផ្លូវ"
                />
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line bg-surface/60">
                    <tr>
                      <th className={ui.th}>ផ្លូវ</th>
                      <th className={ui.th}>ចំនួនកក់</th>
                      <th className={ui.th}>ចំណូល</th>
                      <th className={ui.th}>សមាមាត្រ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routeBreakdown.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-5 py-12 text-center text-xs text-muted">
                          មិនទាន់មានទិន្នន័យទេ
                        </td>
                      </tr>
                    ) : (
                      pagedRouteBreakdown.map((r) => (
                        <tr key={r.route} className={ui.tr}>
                          <td className={`${ui.td} font-semibold text-ink`}>
                            {r.route}
                          </td>
                          <td className={`${ui.td} tabular-nums text-ink`}>
                            {r.bookings.toLocaleString("en-US")}
                          </td>
                          <td className={`${ui.td} font-bold text-accent tabular-nums`}>
                            ${r.revenue.toLocaleString("en-US")}
                          </td>
                          <td className={ui.td}>
                            <div className="h-2 w-32 overflow-hidden rounded-full bg-surface">
                              <div
                                className="h-full rounded-full bg-accent transition-all"
                                style={{
                                  width: `${(r.revenue / maxRevenue) * 100}%`,
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </DataCard>
          </div>

          <div className="min-w-0 lg:col-span-4">
            <DataCard
              title="ស្ថានភាពការកក់"
              subtitle="សមាមាត្រតាមប្រភេទស្ថានភាព"
              bodyClassName="space-y-4 p-5"
            >
              {statusBreakdown.map((s) => (
                <div key={s.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">{s.label}</span>
                    <span className="text-muted tabular-nums">
                      {s.count} ({s.pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface">
                    <div
                      className={`h-full rounded-full ${s.color}`}
                      style={{ width: `${s.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </DataCard>
          </div>
        </div>
        </>
      )}
    </div>
  );
}
