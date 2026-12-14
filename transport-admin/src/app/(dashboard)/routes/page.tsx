"use client";


import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  MapPin,
  Clock,
  Compass,
  TrendingUp,
  Loader2,
  RefreshCw,
  Pencil,
  Trash2,
  ListOrdered,
  Route as RouteIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import PageTopBar from "@/components/ui/PageTopBar";
import KpiGrid, { type KpiItem } from "@/components/ui/KpiGrid";
import DataCard from "@/components/ui/DataCard";
import TablePagination, { paginateItems } from "@/components/ui/TablePagination";
import { BreakdownCard, QuickLinksCard } from "@/components/ui/PageInsights";
import ModalShell from "@/components/ui/ModalShell";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { ui } from "@/components/ui/uiClasses";
import { Building2, CalendarClock } from "lucide-react";
import {
  createRoute,
  getRoutes,
  getRouteStations,
  updateRoute,
  updateRouteStatus,
} from "@/services/routes";
import {
  createStation,
  deleteStation,
  updateStation,
} from "@/services/stations";
import { getLocations } from "@/services/locations";
import { getApiErrorMessage } from "@/services/api";
import {
  buildLocationMap,
  formatLocationName,
  formatRouteLabel,
} from "@/lib/format";
import { useToast } from "@/components/ui/ToastProvider";
import type { ApiLocation, ApiRoute, ApiStation } from "@/types/api";

const STATUS_LABEL: Record<string, string> = {
  active: "សកម្ម",
  inactive: "អសកម្ម",
  seasonal: "រដូវកាល",
};

const STATUS_CLASS: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700",
  inactive: "bg-red-50 text-red-600",
  seasonal: "bg-amber-50 text-amber-700",
};

export default function RoutesPage() {
  const { toast } = useToast();
  const [routes, setRoutes] = useState<ApiRoute[]>([]);
  const [locations, setLocations] = useState<ApiLocation[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingRoute, setEditingRoute] = useState<ApiRoute | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [originId, setOriginId] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [distanceKm, setDistanceKm] = useState("");
  const [durationMins, setDurationMins] = useState("");

  const [stationsRoute, setStationsRoute] = useState<ApiRoute | null>(null);
  const [stations, setStations] = useState<ApiStation[]>([]);
  const [stationsLoading, setStationsLoading] = useState(false);
  const [stopLocationId, setStopLocationId] = useState("");
  const [stopName, setStopName] = useState("");
  const [stopOrder, setStopOrder] = useState("1");
  const [stopAddress, setStopAddress] = useState("");
  const [stopOffset, setStopOffset] = useState("0");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [routesRes, locs] = await Promise.all([
        getRoutes({ page: 1, per_page: 100 }),
        getLocations(),
      ]);
      setRoutes(routesRes.data);
      setLocations(locs);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const locMap = useMemo(() => buildLocationMap(locations), [locations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return routes;
    return routes.filter((r) => {
      const label = formatRouteLabel(r, locMap).toLowerCase();
      return label.includes(q) || String(r.route_id).includes(q);
    });
  }, [routes, locMap, query]);

  const { pagedItems: pagedRoutes, safePage, totalPages } = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize]
  );

  function openCreate() {
    setEditingRoute(null);
    setFormError("");
    setOriginId("");
    setDestinationId("");
    setDistanceKm("");
    setDurationMins("");
    setShowModal(true);
  }

  function openEdit(r: ApiRoute) {
    setEditingRoute(r);
    setFormError("");
    setOriginId(String(r.origin_id));
    setDestinationId(String(r.destination_id));
    setDistanceKm(String(r.distance_km));
    setDurationMins(String(r.estimated_duration_minutes));
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const payload = {
        origin_id: Number(originId),
        destination_id: Number(destinationId),
        distance_km: Number(distanceKm),
        estimated_duration_minutes: Number(durationMins),
      };
      if (editingRoute) {
        await updateRoute(editingRoute.route_id, payload);
        toast.success("កែប្រែផ្លូវដោយជោគជ័យ");
      } else {
        await createRoute(payload);
        toast.success("បន្ថែមផ្លូវថ្មីដោយជោគជ័យ");
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(r: ApiRoute) {
    const nextStatus = r.status === "active" ? "inactive" : "active";
    try {
      await updateRouteStatus(r.route_id, nextStatus);
      toast.success(
        nextStatus === "active"
          ? "បានបើកដំណើរការផ្លូវ"
          : "បានផ្អាកដំណើរការផ្លូវ"
      );
      await loadData();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    }
  }

  async function openStations(r: ApiRoute) {
    setStationsRoute(r);
    setStationsLoading(true);
    setFormError("");
    setStopLocationId(String(r.origin_id));
    try {
      const data = await getRouteStations(r.route_id);
      setStations(data);
      setStopOrder(String(data.length + 1));
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setStationsLoading(false);
    }
  }

  async function handleAddStation(e: React.FormEvent) {
    e.preventDefault();
    if (!stationsRoute) return;
    setSubmitting(true);
    setFormError("");
    try {
      await createStation({
        location_id: Number(stopLocationId || stationsRoute.origin_id),
        route_id: stationsRoute.route_id,
        stop_name: stopName.trim(),
        stop_order: Number(stopOrder),
        address: stopAddress.trim() || undefined,
        arrival_offset_minutes: Number(stopOffset || 0),
      });
      setStopName("");
      setStopAddress("");
      toast.success("បានបន្ថែមស្ថានីយ៍ទៅលើផ្លូវ");
      const data = await getRouteStations(stationsRoute.route_id);
      setStations(data);
      setStopOrder(String(data.length + 1));
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDetachStation(s: ApiStation) {
    if (!stationsRoute) return;
    try {
      await updateStation(s.station_id, {
        location_id: s.location_id,
        stop_name: s.stop_name,
        clear_route: true,
      });
      toast.success("បានដកស្ថានីយ៍ចេញពីផ្លូវ");
      setStations(await getRouteStations(stationsRoute.route_id));
    } catch {
      try {
        await deleteStation(s.station_id);
        toast.success("បានលុបស្ថានីយ៍");
        setStations(await getRouteStations(stationsRoute.route_id));
      } catch (err) {
        const msg = getApiErrorMessage(err);
        setFormError(msg);
        toast.error(msg);
      }
    }
  }

  const activeCount = routes.filter((r) => r.status === "active").length;
  const avgDuration =
    routes.length > 0
      ? Math.round(
          routes.reduce((s, r) => s + r.estimated_duration_minutes, 0) /
            routes.length
        )
      : 0;
  const totalDistanceKm = routes.reduce((s, r) => s + (r.distance_km || 0), 0);
  const maxDistanceKm =
    routes.length > 0 ? Math.max(...routes.map((r) => r.distance_km || 0)) : 0;
  const connectedLocationsCount = useMemo(() => {
    const ids = new Set<number>();
    for (const r of routes) {
      ids.add(r.origin_id);
      ids.add(r.destination_id);
    }
    return ids.size;
  }, [routes]);

  const kpiItems: KpiItem[] = [
    {
      id: "total",
      label: "ផ្លូវសរុប",
      value: routes.length,
      note: "ផ្លូវទាំងអស់",
      icon: RouteIcon,
      tone: "accent",
      featured: true,
    },
    {
      id: "active",
      label: "ផ្លូវសកម្ម",
      value: activeCount,
      note: "កំពុងដំណើរការ",
      icon: TrendingUp,
      tone: "emerald",
    },
    {
      id: "locations",
      label: "ទីតាំងសរុប",
      value: locations.length,
      note: "ស្ថានីយ៍ / ខេត្ត",
      icon: MapPin,
      tone: "blue",
    },
    {
      id: "distance",
      label: "ចម្ងាយបណ្តាញសរុប",
      value: `${totalDistanceKm.toLocaleString("en-US")} km`,
      note: maxDistanceKm > 0 ? `ឆ្ងាយបំផុត ${maxDistanceKm} km` : "ចម្ងាយផ្លូវសរុប",
      icon: Compass,
      tone: "violet",
    },
  ];

  return (
    <div className={ui.page}>
      <PageTopBar
        icon={RouteIcon}
        title="ការគ្រប់គ្រងផ្លូវធ្វើដំណើរ"
        description="គ្រប់គ្រងផ្លូវដឹកជញ្ជូន ចម្ងាយ រយៈពេលប៉ាន់ស្មាន និងស្ថានីយ៍ឈប់តាមផ្លូវ។"
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className={ui.secondaryBtn}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        បង្ហាញទិន្នន័យថ្មី
            </button>
            <button type="button" onClick={openCreate} className={ui.primaryBtn}>
              <Plus className="h-4 w-4" />
              បន្ថែមផ្លូវថ្មី
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={loadData} />

      <KpiGrid items={kpiItems} loading={loading && routes.length === 0} />

      <section className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <BreakdownCard
            title="សង្ខេបស្ថានភាពផ្លូវ"
            subtitle="សមាមាត្រផ្លូវធ្វើដំណើរតាមស្ថានភាព"
            rows={[
              {
                label: "ផ្លូវសកម្ម ",
                count: activeCount,
                pct: Math.round((activeCount / Math.max(1, routes.length)) * 100),
                barClass: "bg-emerald-500",
              },
              {
                label: "តាមរដូវកាល",
                count: routes.filter((r) => r.status === "seasonal").length,
                pct: Math.round((routes.filter((r) => r.status === "seasonal").length / Math.max(1, routes.length)) * 100),
                barClass: "bg-amber-500",
              },
              {
                label: "អសកម្ម ",
                count: routes.filter((r) => r.status === "inactive").length,
                pct: Math.round((routes.filter((r) => r.status === "inactive").length / Math.max(1, routes.length)) * 100),
                barClass: "bg-red-500",
              },
            ]}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <QuickLinksCard
            title="បណ្តាញទីតាំង & ស្ថានីយ៍"
            stats={[
              {
                label: "ចម្ងាយមធ្យម",
                value: `${routes.length > 0 ? Math.round(routes.reduce((s, r) => s + r.distance_km, 0) / routes.length) : 0} km`,
                icon: RouteIcon,
                iconClass: "text-accent",
              },
              {
                label: "រយៈពេលមធ្យម",
                value: `${Math.floor(avgDuration / 60)} ម៉ោង ${avgDuration % 60} នាទី`,
                icon: Clock,
                iconClass: "text-blue-500",
              },
              {
                label: "ទីតាំងបានភ្ជាប់ផ្លូវ",
                value: `${connectedLocationsCount} ខេត្ត-ក្រុង`,
                icon: MapPin,
                iconClass: "text-emerald-500",
              },
            ]}
            links={[
              { label: "ទីតាំង", href: "/locations", icon: MapPin },
              { label: "ស្ថានីយ៍", href: "/stations", icon: Building2 },
              { label: "កាលវិភាគដំណើរ", href: "/trips", icon: CalendarClock, primary: true },
              { label: "ផ្ទាំងគ្រប់គ្រង", href: "/dashboard", icon: TrendingUp },
            ]}
          />
        </div>
      </section>

      <DataCard
        toolbar={
          <>
            <div className="relative min-w-56 flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="ស្វែងរកផ្លូវ..."
                className={ui.searchInput}
              />
            </div>
            <p className="text-xs text-muted">
              សរុប <span className="font-semibold text-ink">{filtered.length}</span> ផ្លូវ
            </p>
          </>
        }
        footer={
          <TablePagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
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
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-line bg-surface/60">
              <tr>
                <th className={ui.th}>លេខកូដ</th>
                <th className={ui.th}>ទិសដៅ</th>
                <th className={ui.th}>ចម្ងាយ</th>
                <th className={ui.th}>រយៈពេលប៉ាន់ស្មាន</th>
                <th className={ui.th}>ស្ថានភាព</th>
                <th className={ui.th}>សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-xs text-muted">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-accent" />
                      កំពុងទាញយកទិន្នន័យ...
                    </span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-xs text-muted">
                    មិនទាន់មានទិន្នន័យផ្លូវទេ
                  </td>
                </tr>
              ) : (
                pagedRoutes.map((r) => (
                  <tr key={r.route_id} className={ui.tr}>
                    <td className={`${ui.td} font-mono text-xs font-semibold text-muted`}>
                      RT-{r.route_id}
                    </td>
                    <td className={ui.td}>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
                        <span className="font-semibold text-ink">
                          {formatRouteLabel(r, locMap)}
                        </span>
                      </div>
                    </td>
                    <td className={`${ui.td} font-medium text-ink tabular-nums`}>
                      {r.distance_km} គីឡូម៉ែត្រ
                    </td>
                    <td className={`${ui.td} text-muted`}>
                      {Math.floor(r.estimated_duration_minutes / 60)} ម៉ោង{" "}
                      {r.estimated_duration_minutes % 60} នាទី
                    </td>
                    <td className={ui.td}>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                          STATUS_CLASS[r.status] || "bg-slate-100 text-muted"
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {STATUS_LABEL[r.status] || r.status}
                      </span>
                    </td>
                    <td className={ui.td}>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openStations(r)}
                          className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-ink transition hover:bg-surface"
                        >
                          <ListOrdered className="h-3.5 w-3.5" /> ស្ថានីយ៍
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className={ui.iconBtn}
                          title="កែប្រែ"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(r)}
                          className="rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-ink transition hover:bg-surface"
                        >
                          {r.status === "active" ? "ផ្អាក" : "បើក"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </DataCard>

      {/* Create / Edit Route Modal */}
      <ModalShell
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editingRoute ? "កែប្រែផ្លូវ" : "បន្ថែមផ្លូវថ្មី"}
        error={formError}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={ui.label}>ទីតាំងចេញដំណើរ</label>
            <select
              required
              value={originId}
              onChange={(e) => setOriginId(e.target.value)}
              className={ui.input}
            >
              <option value="">ជ្រើសរើសទីតាំង</option>
              {locations.map((loc) => (
                <option key={loc.location_id} value={loc.location_id}>
                  {formatLocationName(loc)} ({loc.name})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={ui.label}>ទីតាំងគោលដៅ</label>
            <select
              required
              value={destinationId}
              onChange={(e) => setDestinationId(e.target.value)}
              className={ui.input}
            >
              <option value="">ជ្រើសរើសទីតាំង</option>
              {locations.map((loc) => (
                <option key={loc.location_id} value={loc.location_id}>
                  {formatLocationName(loc)} ({loc.name})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={ui.label}>ចម្ងាយ (km)</label>
              <input
                type="number"
                required
                min={1}
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className={ui.input}
              />
            </div>
            <div>
              <label className={ui.label}>រយៈពេល (នាទី)</label>
              <input
                type="number"
                required
                min={1}
                value={durationMins}
                onChange={(e) => setDurationMins(e.target.value)}
                className={ui.input}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className={ui.secondaryBtn}
            >
              បោះបង់
            </button>
            <button type="submit" disabled={submitting} className={ui.primaryBtn}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              រក្សាទុក
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Route Stations Modal */}
      <ModalShell
        open={Boolean(stationsRoute)}
        onClose={() => setStationsRoute(null)}
        title={
          stationsRoute
            ? `ស្ថានីយ៍តាមផ្លូវ · ${formatRouteLabel(stationsRoute, locMap)}`
            : ""
        }
        subtitle={
          stationsRoute
            ? `គ្រប់គ្រងស្ថានីយ៍ឈប់តាមផ្លូវ (/routes/${stationsRoute.route_id}/stations)`
            : undefined
        }
        error={formError}
        maxWidth="lg"
      >
        <div className="mb-4 max-h-56 divide-y divide-line overflow-y-auto rounded-xl border border-line">
          {stationsLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
              កំពុងទាញយកស្ថានីយ៍...
            </div>
          ) : stations.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted">
              មិនទាន់មានស្ថានីយ៍តាមផ្លូវនេះទេ
            </p>
          ) : (
            stations.map((s) => (
              <div
                key={s.station_id}
                className="flex items-center justify-between px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-ink">
                    #{s.stop_order ?? "—"} · {s.stop_name}
                  </p>
                  <p className="text-xs text-muted">
                    {formatLocationName(locMap[s.location_id])} ·{" "}
                    {s.address || "—"} · +{s.arrival_offset_minutes ?? 0} នាទី
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDetachStation(s)}
                  className={ui.dangerIconBtn}
                  title="ដកស្ថានីយ៍ចេញ"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleAddStation}
          className="space-y-3 border-t border-line pt-4"
        >
          <p className="text-xs font-bold text-ink">
            បន្ថែមស្ថានីយ៍ថ្មីលើផ្លូវនេះ
          </p>
          <select
            required
            value={stopLocationId}
            onChange={(e) => setStopLocationId(e.target.value)}
            className={ui.input}
          >
            {locations.map((loc) => (
              <option key={loc.location_id} value={loc.location_id}>
                {formatLocationName(loc)} ({loc.name})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <input
              required
              value={stopName}
              onChange={(e) => setStopName(e.target.value)}
              placeholder="ឈ្មោះស្ថានីយ៍"
              className={`${ui.input} col-span-2`}
            />
            <input
              type="number"
              required
              min={1}
              value={stopOrder}
              onChange={(e) => setStopOrder(e.target.value)}
              placeholder="លំដាប់"
              className={ui.input}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              value={stopAddress}
              onChange={(e) => setStopAddress(e.target.value)}
              placeholder="អាសយដ្ឋាន"
              className={`${ui.input} col-span-2`}
            />
            <input
              type="number"
              min={0}
              value={stopOffset}
              onChange={(e) => setStopOffset(e.target.value)}
              placeholder="នាទី (+)"
              className={ui.input}
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className={ui.primaryBtn}>
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              បន្ថែមស្ថានីយ៍
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
