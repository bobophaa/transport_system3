"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Compass,
  Navigation,
} from "lucide-react";
import PageTopBar from "@/components/ui/PageTopBar";
import KpiGrid, { type KpiItem } from "@/components/ui/KpiGrid";
import DataCard from "@/components/ui/DataCard";
import TablePagination, { paginateItems } from "@/components/ui/TablePagination";
import { BreakdownCard, QuickLinksCard } from "@/components/ui/PageInsights";
import ModalShell from "@/components/ui/ModalShell";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { ui } from "@/components/ui/uiClasses";
import { Building2, Route as RouteIcon } from "lucide-react";
import {
  createLocation,
  deleteLocation,
  getLocations,
  updateLocation,
} from "@/services/locations";
import { getApiErrorMessage } from "@/services/api";
import { useToast } from "@/components/ui/ToastProvider";
import type { ApiLocation } from "@/types/api";

export default function LocationsPage() {
  const { toast } = useToast();
  const [locations, setLocations] = useState<ApiLocation[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ApiLocation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [name, setName] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [nameKm, setNameKm] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getLocations();
      setLocations(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        (l.name_km ?? "").includes(q) ||
        (l.address ?? "").toLowerCase().includes(q)
    );
  }, [locations, query]);

  const { pagedItems: pagedLocations, safePage, totalPages } = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize]
  );

  function openCreate() {
    setEditing(null);
    setFormError("");
    setName("");
    setNameKm("");
    setAddress("");
    setLatitude("");
    setLongitude("");
    setShowModal(true);
  }

  function openEdit(loc: ApiLocation) {
    setEditing(loc);
    setFormError("");
    setName(loc.name);
    setNameKm(loc.name_km ?? "");
    setAddress(loc.address ?? "");
    setLatitude(loc.latitude != null ? String(loc.latitude) : "");
    setLongitude(loc.longitude != null ? String(loc.longitude) : "");
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const payload = {
        name: name.trim(),
        name_km: nameKm.trim() || undefined,
        address: address.trim() || undefined,
        latitude: latitude ? Number(latitude) : undefined,
        longitude: longitude ? Number(longitude) : undefined,
      };
      if (editing) {
        await updateLocation(editing.location_id, payload);
        toast.success("កែប្រែទីតាំងដោយជោគជ័យ");
      } else {
        await createLocation(payload);
        toast.success("បន្ថែមទីតាំងថ្មីដោយជោគជ័យ");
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

  async function handleDelete(loc: ApiLocation) {
    if (!window.confirm(`លុបទីតាំង "${loc.name_km || loc.name}"?`)) return;
    try {
      await deleteLocation(loc.location_id);
      toast.success("បានលុបទីតាំងដោយជោគជ័យ");
      await loadData();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    }
  }

  const withCoords = locations.filter(
    (l) => l.latitude != null && l.longitude != null
  ).length;
  const withKhmerName = locations.filter((l) => Boolean(l.name_km)).length;

  const kpiItems: KpiItem[] = [
    {
      id: "total",
      label: "ទីតាំងសរុប",
      value: locations.length,
      note: "ខេត្ត-ក្រុងក្នុងប្រព័ន្ធ",
      icon: MapPin,
      tone: "accent",
      featured: true,
    },
    {
      id: "khmer",
      label: "មានឈ្មោះខ្មែរ",
      value: withKhmerName,
      note: "បានបំពេញឈ្មោះ",
      icon: Navigation,
      tone: "blue",
    },
    {
      id: "coords",
      label: "មានកូអរដោនេ",
      value: withCoords,
      note: "Lat / Lng ត្រឹមត្រូវ",
      icon: Compass,
      tone: "emerald",
    },
    {
      id: "filtered",
      label: "កំពុងបង្ហាញ",
      value: filtered.length,
      note: "លទ្ធផលស្វែងរក",
      icon: Search,
      tone: "violet",
    },
  ];

  return (
    <div className={ui.page}>
      <PageTopBar
        icon={MapPin}
        title="គ្រប់គ្រងទីតាំង និងខេត្ត-ក្រុង"
        description="បន្ថែម កែប្រែ និងកំណត់កូអរដោនេទីតាំងសម្រាប់ការបង្កើតផ្លូវធ្វើដំណើរ និងស្ថានីយ៍។"
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className={ui.secondaryBtn}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              ផ្ទុកឡើងវិញ
            </button>
            <button type="button" onClick={openCreate} className={ui.primaryBtn}>
              <Plus className="h-4 w-4" />
              បន្ថែមទីតាំង
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={loadData} />

      <KpiGrid items={kpiItems} loading={loading && locations.length === 0} />

      <section className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <BreakdownCard
            title="	សង្ខេបព័ត៌មានទីតាំង"
            subtitle="	ព័ត៌មានលម្អិតអំពីទីតាំងដែលបានបញ្ចូល"
            rows={[
              {
                label: "មានឈ្មោះទីតាំង",
                count: withKhmerName,
                pct: Math.round((withKhmerName / Math.max(1, locations.length)) * 100),
                barClass: "bg-blue-500",
              },
              {
                label: "មានទីតាំង GPS",
                count: withCoords,
                pct: Math.round((withCoords / Math.max(1, locations.length)) * 100),
                barClass: "bg-emerald-500",
              },
              {
                label: "មានអាសយដ្ឋានពេញលេញ",
                count: locations.filter((l) => Boolean(l.address)).length,
                pct: Math.round((locations.filter((l) => Boolean(l.address)).length / Math.max(1, locations.length)) * 100),
                barClass: "bg-accent",
              },
            ]}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <QuickLinksCard
            title="តំណភ្ជាប់ផ្លូវ & ស្ថានីយ៍"
            stats={[
              {
                label: "ទីតាំងសរុប",
                value: `${locations.length} កន្លែង`,
                icon: MapPin,
                iconClass: "text-accent",
              },
              {
                label: "មានកូអរដោនេ GPS",
                value: `${withCoords} កន្លែង`,
                icon: Compass,
                iconClass: "text-emerald-500",
              },
            ]}
            links={[
              { label: "ស្ថានីយ៍", href: "/stations", icon: Building2 },
              { label: "ផ្លូវដំណើរ", href: "/routes", icon: RouteIcon, primary: true },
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
                placeholder="ស្វែងរកទីតាំង..."
                className={ui.searchInput}
              />
            </div>
            <p className="text-xs text-muted">
              សរុប <span className="font-semibold text-ink">{filtered.length}</span> ទីតាំង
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
            itemLabel="ទីតាំង"
          />
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-line bg-surface/60">
              <tr>
                <th className={ui.th}>លេខកូដ</th>
                <th className={ui.th}>ឈ្មោះ (ខ្មែរ / អង់គ្លេស)</th>
                <th className={ui.th}>អាសយដ្ឋាន</th>
                <th className={ui.th}>កូអរដោនេ (Lat, Lng)</th>
                <th className={ui.th}>សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-xs text-muted">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-accent" />
                      កំពុងទាញយកទិន្នន័យ...
                    </span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-xs text-muted">
                    មិនទាន់មានទីតាំងទេ
                  </td>
                </tr>
              ) : (
                pagedLocations.map((loc) => (
                  <tr key={loc.location_id} className={ui.tr}>
                    <td className={`${ui.td} font-mono text-xs font-semibold text-muted`}>
                      LOC-{loc.location_id}
                    </td>
                    <td className={ui.td}>
                      <div className="flex items-center gap-2.5">
                        <MapPin className="h-4 w-4 shrink-0 text-accent" />
                        <div>
                          <p className="font-semibold text-ink">
                            {loc.name_km || loc.name}
                          </p>
                          <p className="text-xs text-muted">{loc.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className={`${ui.td} text-muted`}>{loc.address || "—"}</td>
                    <td className={`${ui.td} font-mono text-xs text-muted`}>
                      {loc.latitude != null && loc.longitude != null
                        ? `${loc.latitude}, ${loc.longitude}`
                        : "—"}
                    </td>
                    <td className={ui.td}>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(loc)}
                          className={ui.iconBtn}
                          title="កែប្រែ"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(loc)}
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
        title={editing ? "កែប្រែទីតាំង" : "បន្ថែមទីតាំងថ្មី"}
        error={formError}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={ui.label}>ឈ្មោះ (English)</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Phnom Penh"
                className={ui.input}
              />
            </div>
            <div>
              <label className={ui.label}>ឈ្មោះ (ខ្មែរ)</label>
              <input
                value={nameKm}
                onChange={(e) => setNameKm(e.target.value)}
                placeholder="ភ្នំពេញ"
                className={ui.input}
              />
            </div>
          </div>
          <div>
            <label className={ui.label}>អាសយដ្ឋាន</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Orussey Market, Phnom Penh"
              className={ui.input}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={ui.label}>Latitude</label>
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="11.56211"
                className={ui.input}
              />
            </div>
            <div>
              <label className={ui.label}>Longitude</label>
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="104.91814"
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
    </div>
  );
}
