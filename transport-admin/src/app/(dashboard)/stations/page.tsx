"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Plus,
  RefreshCw,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Route as RouteIcon,
  MapPin,
} from "lucide-react";
import PageTopBar from "@/components/ui/PageTopBar";
import KpiGrid, { type KpiItem } from "@/components/ui/KpiGrid";
import DataCard from "@/components/ui/DataCard";
import TablePagination, { paginateItems } from "@/components/ui/TablePagination";
import { BreakdownCard, QuickLinksCard } from "@/components/ui/PageInsights";
import ModalShell from "@/components/ui/ModalShell";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { ui } from "@/components/ui/uiClasses";
import { CalendarClock } from "lucide-react";
import {
  createStation,
  deleteStation,
  getStations,
  updateStation,
} from "@/services/stations";
import { getLocations } from "@/services/locations";
import { getRoutes } from "@/services/routes";
import { getApiErrorMessage } from "@/services/api";
import {
  buildLocationMap,
  formatLocationName,
  formatRouteLabel,
  toKhmerDigits,
} from "@/lib/format";
import { useToast } from "@/components/ui/ToastProvider";
import type { ApiLocation, ApiRoute, ApiStation } from "@/types/api";

export default function StationsPage() {
  const { toast } = useToast();
  const [stations, setStations] = useState<ApiStation[]>([]);
  const [locations, setLocations] = useState<ApiLocation[]>([]);
  const [routes, setRoutes] = useState<ApiRoute[]>([]);
  const [locationFilter, setLocationFilter] = useState("");
  const [routeFilter, setRouteFilter] = useState("");
  const [query, setQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ApiStation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [locationId, setLocationId] = useState("");
  const [stopName, setStopName] = useState("");
  const [routeId, setRouteId] = useState("");
  const [stopOrder, setStopOrder] = useState("");
  const [offsetMins, setOffsetMins] = useState("0");
  const [address, setAddress] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const [stRes, locRes, rtRes] = await Promise.allSettled([
      getStations({
        location_id: locationFilter ? Number(locationFilter) : undefined,
        route_id: routeFilter ? Number(routeFilter) : undefined,
      }),
      getLocations(),
      getRoutes({ page: 1, per_page: 100 }),
    ]);

    if (stRes.status === "fulfilled") setStations(stRes.value);
    else setError(getApiErrorMessage(stRes.reason));
    if (locRes.status === "fulfilled") setLocations(locRes.value);
    if (rtRes.status === "fulfilled") setRoutes(rtRes.value.data);
    setLoading(false);
  }, [locationFilter, routeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const locMap = useMemo(() => buildLocationMap(locations), [locations]);
  const routeMap = useMemo(() => {
    const m: Record<number, ApiRoute> = {};
    for (const r of routes) m[r.route_id] = r;
    return m;
  }, [routes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stations;
    return stations.filter(
      (s) =>
        s.stop_name.toLowerCase().includes(q) ||
        (s.address ?? "").toLowerCase().includes(q) ||
        formatLocationName(locMap[s.location_id]).toLowerCase().includes(q)
    );
  }, [stations, locMap, query]);

  const { pagedItems: pagedStations, safePage, totalPages } = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize]
  );

  function openCreate() {
    setEditing(null);
    setFormError("");
    setLocationId(locations[0] ? String(locations[0].location_id) : "");
    setStopName("");
    setRouteId("");
    setStopOrder("");
    setOffsetMins("0");
    setAddress("");
    setShowModal(true);
  }

  function openEdit(st: ApiStation) {
    setEditing(st);
    setFormError("");
    setLocationId(String(st.location_id));
    setStopName(st.stop_name);
    setRouteId(st.route_id ? String(st.route_id) : "");
    setStopOrder(st.stop_order != null ? String(st.stop_order) : "");
    setOffsetMins(
      st.arrival_offset_minutes != null
        ? String(st.arrival_offset_minutes)
        : "0"
    );
    setAddress(st.address ?? "");
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if ((routeId && !stopOrder) || (!routeId && stopOrder)) {
      setFormError(
        "សូមបញ្ចូលទាំង ផ្លូវ (Route) និង លំដាប់ (Stop order) ជាមួយគ្នា ឬទុកឱ្យទទេទាំងពីរ"
      );
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        location_id: Number(locationId),
        stop_name: stopName.trim(),
        address: address.trim() || undefined,
        route_id: routeId ? Number(routeId) : undefined,
        stop_order: stopOrder ? Number(stopOrder) : undefined,
        arrival_offset_minutes: routeId ? Number(offsetMins || 0) : undefined,
        clear_route:
          editing && editing.route_id && !routeId ? true : undefined,
      };
      if (editing) {
        await updateStation(editing.station_id, payload);
        toast.success("កែប្រែចំណតដោយជោគជ័យ");
      } else {
        await createStation(payload);
        toast.success("បន្ថែមចំណតថ្មីដោយជោគជ័យ");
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

  async function handleDelete(st: ApiStation) {
    if (!window.confirm(`លុបចំណត "${st.stop_name}"?`)) return;
    try {
      await deleteStation(st.station_id);
      toast.success("បានលុបចំណតដោយជោគជ័យ");
      await loadData();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    }
  }

  const linkedCount = stations.filter((s) => Boolean(s.route_id)).length;

  const kpiItems: KpiItem[] = [
    {
      id: "total",
      label: "ចំណតសរុប",
      value: stations.length,
      note: "នៅក្នុងប្រព័ន្ធ",
      icon: Building2,
      tone: "accent",
      featured: true,
    },
    {
      id: "linked",
      label: "ចំណតដែលបានភ្ជាប់ផ្លូវ",
      value: linkedCount,
      note: "ចំណតដែលកំពុងប្រើប្រាស់",
      icon: RouteIcon,
      tone: "emerald",
    },
    {
      id: "locations",
      label: "ទីតាំង",
      value: locations.length,
      note: "ខេត្ត-ក្រុង",
      icon: MapPin,
      tone: "blue",
    },
    {
      id: "filtered",
      label: "ចំនួនលទ្ធផលដែលបង្ហាញ",
      value: filtered.length,
      note: "លទ្ធផលស្វែងរក",
      icon: Search,
      tone: "violet",
    },
  ];

  return (
    <div className={ui.page}>
      <PageTopBar
        icon={Building2}
        title="គ្រប់គ្រងចំណតឡើង-ចុះ"
        description="គ្រប់គ្រងចំណតតាមទីតាំង ភ្ជាប់ចំណតទៅនឹងផ្លូវធ្វើដំណើរ និងកំណត់លំដាប់នៃការឈប់។"
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className={ui.secondaryBtn}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              ធ្វើបច្ចុប្បន្នភាព
            </button>
            <button type="button" onClick={openCreate} className={ui.primaryBtn}>
              <Plus className="h-4 w-4" />
              បន្ថែមចំណត
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={loadData} />

      <KpiGrid items={kpiItems} loading={loading && stations.length === 0} />

      <section className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <BreakdownCard
            title="ស្ថិតិនៃការភ្ជាប់ចំណតទៅផ្លូវធ្វើដំណើរ"
            subtitle="ស្ថានភាពនៃការភ្ជាប់ចំណត និងអាសយដ្ឋាន"
            rows={[
              {
                label: "បានភ្ជាប់ទៅផ្លូវ",
                count: linkedCount,
                pct: Math.round((linkedCount / Math.max(1, stations.length)) * 100),
                barClass: "bg-emerald-500",
              },
              {
                label: "មិនទាន់ភ្ជាប់ទៅផ្លូវ",
                count: stations.length - linkedCount,
                pct: Math.round(((stations.length - linkedCount) / Math.max(1, stations.length)) * 100),
                barClass: "bg-amber-500",
              },
              {
                label: "មានអាសយដ្ឋានច្បាស់លាស់",
                count: stations.filter((s) => Boolean(s.address)).length,
                pct: Math.round((stations.filter((s) => Boolean(s.address)).length / Math.max(1, stations.length)) * 100),
                barClass: "bg-blue-500",
              },
            ]}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <QuickLinksCard
            title="ទិន្នន័យពាក់ព័ន្ធ"
            stats={[
              {
                label: "ទីតាំងសរុប",
                value: `${locations.length} ទីតាំង`,
                icon: MapPin,
                iconClass: "text-blue-500",
              },
              {
                label: "ផ្លូវធ្វើដំណើរសរុប",
                value: `${routes.length} ផ្លូវ`,
                icon: RouteIcon,
                iconClass: "text-accent",
              },
            ]}
            links={[
              { label: "គ្រប់គ្រងទីតាំង", href: "/locations", icon: MapPin },
              { label: "ផ្លូវធ្វើដំណើរ", href: "/routes", icon: RouteIcon, primary: true },
              { label: "ជើងធ្វើដំណើរ", href: "/trips", icon: CalendarClock },
              { label: "ផ្ទាំងគ្រប់គ្រង", href: "/dashboard", icon: Building2 },
            ]}
          />
        </div>
      </section>

      <DataCard
        toolbar={
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="ស្វែងរកឈ្មោះចំណត ឬអាសយដ្ឋាន..."
                  className={ui.searchInput}
                />
              </div>
              <select
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value);
                  setPage(1);
                }}
                className={ui.select}
              >
                <option value="">ជ្រើសរើសទីតាំង៖ ទាំងអស់</option>
                {locations.map((loc) => (
                  <option key={loc.location_id} value={loc.location_id}>
                    {formatLocationName(loc)}
                  </option>
                ))}
              </select>
              <select
                value={routeFilter}
                onChange={(e) => {
                  setRouteFilter(e.target.value);
                  setPage(1);
                }}
                className={ui.select}
              >
                <option value="">ជ្រើសរើសផ្លូវ៖ ទាំងអស់</option>
                {routes.map((r) => (
                  <option key={r.route_id} value={r.route_id}>
                    {formatRouteLabel(r, locMap)}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-muted">
              ចំណតសរុប{" "}
              <span className="font-semibold text-ink">
                {toKhmerDigits(filtered.length)}
              </span>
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
            itemLabel=""
            khmerNumerals
            totalConnectorLabel="ក្នុងចំណោមចំណតសរុប"
            perPageLabel="ក្នុងមួយទំព័រ"
          />
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-line bg-surface/60">
              <tr>
                <th className={ui.th}>លេខសម្គាល់</th>
                <th className={ui.th}>ឈ្មោះចំណត</th>
                <th className={ui.th}>ខេត្ត-ក្រុង</th>
                <th className={ui.th}>ផ្លូវធ្វើដំណើរ / លំដាប់ឈប់</th>
                <th className={ui.th}>អាសយដ្ឋាន</th>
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
                    មិនទាន់មានចំណតទេ
                  </td>
                </tr>
              ) : (
                pagedStations.map((st) => (
                  <tr key={st.station_id} className={ui.tr}>
                    <td className={`${ui.td} font-mono text-xs font-semibold text-muted`}>
                      ST-{st.station_id}
                    </td>
                    <td className={ui.td}>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 shrink-0 text-accent" />
                        <span className="font-semibold text-ink">{st.stop_name}</span>
                      </div>
                    </td>
                    <td className={`${ui.td} text-sm text-ink`}>
                      {formatLocationName(locMap[st.location_id])}
                    </td>
                    <td className={ui.td}>
                      {st.route_id ? (
                        <div>
                          <p className="text-xs font-medium text-ink">
                            {formatRouteLabel(routeMap[st.route_id], locMap)}
                          </p>
                          <p className="text-[11px] text-muted">
                            លំដាប់ទី{" "}
                            {st.stop_order != null
                              ? toKhmerDigits(st.stop_order)
                              : "—"}{" "}
                            · បន្ថែម{" "}
                            {toKhmerDigits(st.arrival_offset_minutes ?? 0)} នាទី
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-muted">មិនទាន់ភ្ជាប់ទៅផ្លូវ</span>
                      )}
                    </td>
                    <td className={`${ui.td} text-xs text-muted`}>
                      {st.address || "—"}
                    </td>
                    <td className={ui.td}>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(st)}
                          className={ui.iconBtn}
                          title="កែប្រែ"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(st)}
                          className={ui.dangerIconBtn}
                          title="លុប"
                        >
                          <Trash2 className="h-4 w-4" />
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

      <ModalShell
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? "កែប្រែចំណត" : "បន្ថែមចំណតថ្មី"}
        error={formError}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className={ui.label}>ខេត្ត-ក្រុង *</label>
            <select
              required
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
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
            <label className={ui.label}>ឈ្មោះចំណត *</label>
            <input
              required
              value={stopName}
              onChange={(e) => setStopName(e.target.value)}
              placeholder="ចំណតអូរឫស្សី"
              className={ui.input}
            />
          </div>
          <div>
            <label className={ui.label}>អាសយដ្ឋាន</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street 182, Phnom Penh"
              className={ui.input}
            />
          </div>
          <div>
            <label className={ui.label}>ផ្លូវធ្វើដំណើរ (ស្រេចចិត្ត)</label>
            <select
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              className={ui.input}
            >
              <option value="">មិនទាន់ភ្ជាប់ទៅផ្លូវ</option>
              {routes.map((r) => (
                <option key={r.route_id} value={r.route_id}>
                  {formatRouteLabel(r, locMap)}
                </option>
              ))}
            </select>
          </div>
          {routeId && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={ui.label}>លំដាប់ឈប់ *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={stopOrder}
                  onChange={(e) => setStopOrder(e.target.value)}
                  className={ui.input}
                />
              </div>
              <div>
                <label className={ui.label}>នាទីមកដល់ (+)</label>
                <input
                  type="number"
                  min={0}
                  value={offsetMins}
                  onChange={(e) => setOffsetMins(e.target.value)}
                  className={ui.input}
                />
              </div>
            </div>
          )}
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
    </div>
  );
}
