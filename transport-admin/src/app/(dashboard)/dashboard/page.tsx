"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  Bus,
  CalendarDays,
  LayoutGrid,
  Loader2,
  MapPin,
  RefreshCw,
  Ticket,
  TrendingUp,
  Users,
  ArrowUpRight,
} from "lucide-react";

import PageTopBar from "@/components/ui/PageTopBar";
import KpiGrid, { type KpiItem } from "@/components/ui/KpiGrid";
import DataCard from "@/components/ui/DataCard";
import TablePagination, { paginateItems } from "@/components/ui/TablePagination";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { ui } from "@/components/ui/uiClasses";

import BookingTrendCard from "@/components/dashboard/BookingTrendCard";
import FleetDonutCard from "@/components/dashboard/FleetDonutCard";
import TopRoutes from "@/components/dashboard/TopRoutes";
import WeeklyChart from "@/components/dashboard/WeeklyChart";

import { getApiErrorMessage, getStoredUser } from "@/services/api";
import { getBookings } from "@/services/bookings";
import { getLocations } from "@/services/locations";
import { getPassengers } from "@/services/passengers";
import { getRoutes } from "@/services/routes";
import { getTrips } from "@/services/trips";
import { getVehicles, getVehicleTypes } from "@/services/vehicles";

import {
  buildLocationMap,
  formatDateTime,
  formatRouteLabel,
} from "@/lib/format";
import { cn } from "@/lib/utils";

import type {
  ApiBooking,
  ApiLocation,
  ApiRoute,
  ApiTrip,
  ApiVehicle,
  ApiVehicleType,
} from "@/types/api";
import type { TopRoute, TripRow, WeeklyPoint } from "@/types/dashboard";

const KHMER_DAYS = [
  "អាទិត្យ",
  "ច័ន្ទ",
  "អង្គារ",
  "ពុធ",
  "ព្រហស្បតិ៍",
  "សុក្រ",
  "សៅរ៍",
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "សួស្តីពេលព្រឹក";
  if (hour < 18) return "សួស្តីពេលរសៀល";
  return "សួស្តីពេលល្ងាច";
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [tripsPage, setTripsPage] = useState(1);
  const [error, setError] = useState("");
  const [adminName, setAdminName] = useState("Admin");

  const [trips, setTrips] = useState<ApiTrip[]>([]);
  const [routes, setRoutes] = useState<ApiRoute[]>([]);
  const [locations, setLocations] = useState<ApiLocation[]>([]);
  const [vehicles, setVehicles] = useState<ApiVehicle[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<ApiVehicleType[]>([]);
  const [bookings, setBookings] = useState<ApiBooking[]>([]);

  const [totals, setTotals] = useState({
    passengers: 0,
    bookings: 0,
    trips: 0,
    vehicles: 0,
  });

  useEffect(() => {
    const user = getStoredUser();
    if (user && (user.first_name || user.last_name)) {
      setAdminName(`${user.first_name ?? ""} ${user.last_name ?? ""}`.trim());
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const [
      tripsRes,
      routesRes,
      locsRes,
      vehiclesRes,
      vTypesRes,
      bookingsRes,
      passengersRes,
    ] = await Promise.allSettled([
      getTrips({ page: 1, per_page: 50 }),
      getRoutes({ page: 1, per_page: 50 }),
      getLocations(),
      getVehicles({ page: 1, per_page: 100 }),
      getVehicleTypes(),
      getBookings({ page: 1, per_page: 100 }),
      getPassengers({ page: 1, per_page: 1 }),
    ]);

    const errors: string[] = [];

    if (tripsRes.status === "fulfilled") setTrips(tripsRes.value.data);
    else errors.push(`Trips: ${getApiErrorMessage(tripsRes.reason)}`);

    if (routesRes.status === "fulfilled") setRoutes(routesRes.value.data);
    else errors.push(`Routes: ${getApiErrorMessage(routesRes.reason)}`);

    if (locsRes.status === "fulfilled") setLocations(locsRes.value);
    else errors.push(`Locations: ${getApiErrorMessage(locsRes.reason)}`);

    if (vehiclesRes.status === "fulfilled") setVehicles(vehiclesRes.value.data);
    else errors.push(`Vehicles: ${getApiErrorMessage(vehiclesRes.reason)}`);

    if (vTypesRes.status === "fulfilled") setVehicleTypes(vTypesRes.value);

    if (bookingsRes.status === "fulfilled") setBookings(bookingsRes.value.data);
    else errors.push(`Bookings: ${getApiErrorMessage(bookingsRes.reason)}`);

    if (passengersRes.status === "rejected") {
      errors.push(`Passengers: ${getApiErrorMessage(passengersRes.reason)}`);
    }

    setTotals({
      passengers:
        passengersRes.status === "fulfilled"
          ? passengersRes.value.meta?.total ?? passengersRes.value.data.length
          : 0,
      bookings:
        bookingsRes.status === "fulfilled"
          ? bookingsRes.value.meta?.total ?? bookingsRes.value.data.length
          : 0,
      trips:
        tripsRes.status === "fulfilled"
          ? tripsRes.value.meta?.total ?? tripsRes.value.data.length
          : 0,
      vehicles:
        vehiclesRes.status === "fulfilled"
          ? vehiclesRes.value.meta?.total ?? vehiclesRes.value.data.length
          : 0,
    });

    setError(errors.join(" · "));
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const locMap = useMemo(() => buildLocationMap(locations), [locations]);

  const routeMap = useMemo(() => {
    const map: Record<number, ApiRoute> = {};
    for (const r of routes) map[r.route_id] = r;
    return map;
  }, [routes]);

  const vehicleMap = useMemo(() => {
    const map: Record<number, ApiVehicle> = {};
    for (const v of vehicles) map[v.vehicle_id] = v;
    return map;
  }, [vehicles]);

  const vTypeMap = useMemo(() => {
    const map: Record<number, string> = {};
    for (const t of vehicleTypes) map[t.vehicle_type_id] = t.type_name;
    return map;
  }, [vehicleTypes]);

  const totalRevenue = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.booking_status !== "cancelled" && b.booking_status !== "expired"
        )
        .reduce((sum, b) => sum + (b.total_amount || 0), 0),
    [bookings]
  );

  const confirmedCount = bookings.filter(
    (b) => b.booking_status === "confirmed"
  ).length;
  const pendingCount = bookings.filter(
    (b) => b.booking_status === "pending"
  ).length;
  const activeTrips = trips.filter(
    (t) => t.status === "ongoing" || t.status === "boarding"
  ).length;
  const availableVehicles = vehicles.filter(
    (v) => v.status === "available"
  ).length;
  const onTripVehicles = vehicles.filter((v) => v.status === "on_trip").length;
  const maintenanceVehicles = vehicles.filter(
    (v) => v.status === "maintenance"
  ).length;
  const activeRoutes = routes.filter((r) => r.status === "active").length;
  const totalSeats = vehicles.reduce(
    (sum, v) => sum + (v.seat_capacity || 0),
    0
  );
  const fleetUtilization =
    totals.vehicles > 0
      ? Math.round(((availableVehicles + onTripVehicles) / totals.vehicles) * 100)
      : 0;

  const kpiItems: KpiItem[] = [
    {
      id: "revenue",
      label: "ចំណូលសរុប",
      value: `$${totalRevenue.toLocaleString("en-US")}`,
      note: "ប្រាក់ចំណូលដែលទទួលបាន",
      badge: `${confirmedCount} បានបញ្ជាក់`,
      icon: Banknote,
      tone: "accent",
      featured: true,
      href: "/reports",
    },
    {
      id: "bookings",
      label: "ការកក់សរុប",
      value: totals.bookings.toLocaleString("en-US"),
      note: `${pendingCount} កំពុងរង់ចាំ`,
      badge: totals.bookings > 0 ? `${Math.round((confirmedCount / Math.max(1, bookings.length)) * 100)}%` : undefined,
      icon: Ticket,
      tone: "blue",
      href: "/bookings",
    },
    {
      id: "passengers",
      label: "អ្នកដំណើរសរុប",
      value: totals.passengers.toLocaleString("en-US"),
      note: "គណនីក្នុងប្រព័ន្ធ",
      icon: Users,
      tone: "violet",
      href: "/passengers",
    },
    {
      id: "trips",
      label: "ជើងដំណើរសរុប",
      value: totals.trips.toLocaleString("en-US"),
      note: `${activeTrips} កំពុងដំណើរការ`,
      icon: CalendarDays,
      tone: "emerald",
      href: "/trips",
    },
  ];

  const weeklyData: WeeklyPoint[] = useMemo(() => {
    const byDay: Record<string, { revenue: number; tickets: number }> = {};

    for (const booking of bookings) {
      const date = new Date(booking.booking_date);
      const dayLabel = Number.isNaN(date.getTime())
        ? "ផ្សេងៗ"
        : KHMER_DAYS[date.getDay()];

      if (!byDay[dayLabel]) byDay[dayLabel] = { revenue: 0, tickets: 0 };
      byDay[dayLabel].tickets += 1;
      if (booking.booking_status !== "cancelled") {
        byDay[dayLabel].revenue += booking.total_amount || 0;
      }
    }

    return KHMER_DAYS.slice(1, 6).map((day) => ({
      day,
      revenue: byDay[day]?.revenue ?? 0,
      tickets: byDay[day]?.tickets ?? 0,
    }));
  }, [bookings]);

  const topRoutes: TopRoute[] = useMemo(() => {
    const tripToRoute: Record<number, number> = {};
    for (const trip of trips) tripToRoute[trip.trip_id] = trip.route_id;

    const counts: Record<number, { tickets: number; revenue: number }> = {};
    for (const booking of bookings) {
      const routeId = tripToRoute[booking.trip_id];
      if (!routeId) continue;
      if (!counts[routeId]) counts[routeId] = { tickets: 0, revenue: 0 };
      counts[routeId].tickets += 1;
      counts[routeId].revenue += booking.total_amount || 0;
    }

    return routes.slice(0, 5).map((route) => ({
      id: String(route.route_id),
      name: formatRouteLabel(route, locMap),
      tickets: counts[route.route_id]?.tickets ?? 0,
      revenue: counts[route.route_id]?.revenue ?? 0,
      occupancy: route.status === "active" ? 85 : 0,
    }));
  }, [routes, trips, bookings, locMap]);

  const recentTrips: TripRow[] = useMemo(() => {
    return trips.map((trip) => {
      const route = routeMap[trip.route_id];
      const vehicle = vehicleMap[trip.vehicle_id];
      const { date, time } = formatDateTime(trip.departure_datetime);
      const busLabel = vehicle
        ? `${vTypeMap[vehicle.vehicle_type_id] ?? vehicle.vehicle_class.toUpperCase()} (${vehicle.license_plate})`
        : `Vehicle #${trip.vehicle_id}`;

      return {
        id: `#TRP-${trip.trip_id}`,
        route: formatRouteLabel(route, locMap) || `Route #${trip.route_id}`,
        busType: busLabel,
        dateLabel: date,
        timeLabel: time,
        passengers: vehicle?.seat_capacity ?? 0,
        status:
          trip.status === "ongoing" ||
          trip.status === "completed" ||
          trip.status === "boarding"
            ? "departed"
            : "waiting",
      };
    });
  }, [trips, routeMap, vehicleMap, vTypeMap, locMap]);

  const {
    pagedItems: pagedRecentTrips,
    safePage: safeTripsPage,
    totalPages: recentTripsTotalPages,
  } = useMemo(() => paginateItems(recentTrips, tripsPage, 5), [recentTrips, tripsPage]);

  return (
    <div className={ui.page}>
      <PageTopBar
        icon={LayoutGrid}
        title={`${getGreeting()}, ${adminName}`}
        description="ទិន្នន័យសង្ខេបនៃអំពីការធ្វើដំណើរ និងចំណូលប្រចាំថ្ងៃ"
        actions={
          <>
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className={ui.secondaryBtn}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            បង្ហាញទិន្នន័យថ្មី
            </button>
            <Link href="/reports" className={ui.primaryBtn}>
              <TrendingUp className="h-4 w-4" />
              របាយការណ៍លម្អិត
            </Link>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={() => void loadData()} />

      {/* Row 1: 4 KPI cards */}
      <KpiGrid items={kpiItems} loading={loading && trips.length === 0} />

      {/* Row 2: Trend chart + Fleet Donut + Top 5 Routes */}
      <section className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <BookingTrendCard data={weeklyData} />
        </div>
        <div className="min-w-0 lg:col-span-4">
          <FleetDonutCard
            available={availableVehicles}
            onTrip={onTripVehicles}
            maintenance={maintenanceVehicles}
            totalSeats={totalSeats}
          />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <TopRoutes routes={topRoutes} />
        </div>
      </section>

      {/* Row 3: Recent Trips + Bookings vs Revenue + Quick Insights */}
      <section className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <DataCard
            title="ដំណើរថ្មីៗ"
            headerRight={
              <Link
                href="/trips"
                className="text-xs font-semibold text-accent hover:underline"
              >
                មើលទាំងអស់
              </Link>
            }
            footer={
              recentTrips.length > 0 ? (
                <TablePagination
                  page={safeTripsPage}
                  totalPages={recentTripsTotalPages}
                  totalItems={recentTrips.length}
                  onPageChange={setTripsPage}
                  itemLabel="ជើង"
                  compact
                />
              ) : undefined
            }
          >
            {loading && trips.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted">
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
                កំពុងទាញយកទិន្នន័យ...
              </div>
            ) : recentTrips.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted">
                មិនទាន់មានជើងដំណើរថ្មីៗទេ
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-line bg-surface/60 text-[11px] font-semibold uppercase text-muted">
                    <tr>
                      <th className="px-4 py-2.5">លេខកូដ</th>
                      <th className="px-4 py-2.5">ទិសដៅ</th>
                      <th className="px-4 py-2.5">ពេលវេលា</th>
                      <th className="px-4 py-2.5 text-right">ស្ថានភាព</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRecentTrips.map((trip) => (
                      <tr
                        key={trip.id}
                        className="border-b border-line last:border-0 hover:bg-surface/50"
                      >
                        <td className="px-4 py-3 font-mono font-semibold text-ink">
                          {trip.id}
                        </td>
                        <td className="max-w-[160px] truncate px-4 py-3 font-medium text-ink">
                          {trip.route}
                        </td>
                        <td className="px-4 py-3 text-muted">
                          {trip.dateLabel}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                              trip.status === "departed"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-orange-50 text-accent-dark dark:text-orange-300"
                            )}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {trip.status === "departed" ? "ចេញដំណើរ" : "រង់ចាំ"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DataCard>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <WeeklyChart data={weeklyData} />
        </div>

        <div className="min-w-0 lg:col-span-3">
          <DataCard title="សង្ខេបប្រតិបត្តិការ" bodyClassName="flex h-full flex-col justify-between p-5">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">សមត្ថភាពយានជំនិះសកម្ម</span>
                  <span className="font-bold text-ink tabular-nums">
                    {fleetUtilization}%
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-500"
                    style={{ width: `${fleetUtilization}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2.5 border-t border-line pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted">
                    <MapPin className="h-3.5 w-3.5 text-accent" />
                    ផ្លូវកំពុងដំណើរការ
                  </span>
                  <span className="font-bold text-ink tabular-nums">
                    {activeRoutes} / {routes.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted">
                    <Bus className="h-3.5 w-3.5 text-emerald-500" />
                    រថយន្តទំនេរ
                  </span>
                  <span className="font-bold text-ink tabular-nums">
                    {availableVehicles} គ្រឿង
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted">
                    <Ticket className="h-3.5 w-3.5 text-blue-500" />
                    កំពុងរង់ចាំទូទាត់
                  </span>
                  <span className="font-bold text-ink tabular-nums">
                    {pendingCount} កក់
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-line pt-4">
              <Link
                href="/bookings"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-surface/60 px-3 py-2 text-xs font-semibold text-ink transition hover:border-accent/40 hover:bg-surface"
              >
                ការកក់ <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/trips"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-white transition hover:bg-accent-dark"
              >
                ជើងដំណើរ <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </DataCard>
        </div>
      </section>
    </div>
  );
}
