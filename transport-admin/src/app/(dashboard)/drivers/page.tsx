"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  UserRound,
  Star,
  Coffee,
  Loader2,
  RefreshCw,
  Pencil,
  KeyRound,
  History,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import PageTopBar from "@/components/ui/PageTopBar";
import KpiGrid, { type KpiItem } from "@/components/ui/KpiGrid";
import DataCard from "@/components/ui/DataCard";
import { BreakdownCard, QuickLinksCard } from "@/components/ui/PageInsights";
import ModalShell from "@/components/ui/ModalShell";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { ui } from "@/components/ui/uiClasses";
import { Bus, CalendarClock } from "lucide-react";
import {
  createStaff,
  getDriverById,
  getDrivers,
  getStaff,
  resetStaffPassword,
  updateStaff,
  updateStaffStatus,
} from "@/services/drivers";
import { getApiErrorMessage } from "@/services/api";
import { formatDateTime, getInitials } from "@/lib/format";
import { useToast } from "@/components/ui/ToastProvider";
import type { AccountStatus, ApiStaffView, ApiTrip } from "@/types/api";

const STATUS_LABEL: Record<AccountStatus, string> = {
  active: "សកម្ម",
  inactive: "អសកម្ម",
  suspended: "ត្រូវបានផ្អាក",
};

const STATUS_CLASS: Record<AccountStatus, string> = {
  active: "bg-emerald-50 text-emerald-700",
  inactive: "bg-slate-100 text-muted",
  suspended: "bg-red-50 text-red-600",
};

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={cn(
            "h-3 w-3",
            s <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "fill-line text-line"
          )}
        />
      ))}
      <span className="ml-1 text-xs font-semibold text-muted tabular-nums">
        {rating.toFixed(1)}
      </span>
    </div>
  );
}

export default function DriversPage() {
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<"drivers" | "staff">("drivers");
  const [drivers, setDrivers] = useState<ApiStaffView[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<ApiStaffView | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"DRIVER" | "STAFF" | "ADMIN">("DRIVER");
  const [birthday, setBirthday] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseExpiry, setLicenseExpiry] = useState("");

  const [historyDriver, setHistoryDriver] = useState<ApiStaffView | null>(null);
  const [historyTrips, setHistoryTrips] = useState<ApiTrip[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res =
        viewMode === "drivers"
          ? await getDrivers({ page: 1, per_page: 100 })
          : await getStaff({ page: 1, per_page: 100 });
      setDrivers(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [viewMode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return drivers;
    return drivers.filter((d) => {
      const fullName = `${d.first_name} ${d.last_name}`.toLowerCase();
      return (
        fullName.includes(q) ||
        d.phone_number.includes(q) ||
        d.email.toLowerCase().includes(q) ||
        (d.license_number ?? "").toLowerCase().includes(q)
      );
    });
  }, [drivers, query]);

  function openCreate() {
    setEditingStaff(null);
    setFormError("");
    setFirstName("");
    setLastName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setRole(viewMode === "drivers" ? "DRIVER" : "STAFF");
    setBirthday("");
    setLicenseNumber("");
    setLicenseExpiry("");
    setShowModal(true);
  }

  function openEdit(d: ApiStaffView) {
    setEditingStaff(d);
    setFormError("");
    setFirstName(d.first_name);
    setLastName(d.last_name);
    setEmail(d.email);
    setPhone(d.phone_number ?? "");
    setPassword("");
    const upperRole = (d.role || "DRIVER").toUpperCase();
    setRole(
      upperRole === "ADMIN" || upperRole === "STAFF" ? upperRole : "DRIVER"
    );
    setBirthday(d.birthday ? d.birthday.slice(0, 10) : "");
    setLicenseNumber(d.license_number ?? "");
    setLicenseExpiry(d.license_expiry ? d.license_expiry.slice(0, 10) : "");
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setFormError("");
    try {
      if (editingStaff) {
        await updateStaff(editingStaff.staff_id, {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          phone_number: phone.trim() || undefined,
          role,
          birthday: birthday || undefined,
          license_number: licenseNumber.trim() || undefined,
          license_expiry: licenseExpiry || undefined,
        });
        toast.success("កែប្រែព័ត៌មានបុគ្គលិកដោយជោគជ័យ");
      } else {
        await createStaff({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          phone_number: phone.trim() || undefined,
          password,
          role: role === "ADMIN" ? "STAFF" : role,
          birthday: birthday || undefined,
          license_number: licenseNumber.trim() || undefined,
          license_expiry: licenseExpiry || undefined,
        });
        toast.success("បន្ថែមបុគ្គលិកថ្មីដោយជោគជ័យ");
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

  async function handleStatusChange(id: number, status: AccountStatus) {
    try {
      await updateStaffStatus(id, status);
      toast.success("បានផ្លាស់ប្តូរស្ថានភាពបុគ្គលិក");
      await loadData();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    }
  }

  async function handleResetPassword(d: ApiStaffView) {
    const newPw = window.prompt(
      `បញ្ចូលលេខសម្ងាត់ថ្មីសម្រាប់ ${d.first_name} ${d.last_name}:`
    );
    if (!newPw) return;
    try {
      await resetStaffPassword(d.staff_id, newPw);
      toast.success(
        `បានផ្លាស់ប្តូរលេខសម្ងាត់សម្រាប់ ${d.first_name} ${d.last_name}`
      );
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    }
  }

  async function openHistory(d: ApiStaffView) {
    setHistoryDriver(d);
    setHistoryTrips([]);
    setHistoryLoading(true);
    try {
      const res = await getDriverById(d.staff_id, { page: 1, per_page: 20 });
      setHistoryTrips(res.trips ?? []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setHistoryLoading(false);
    }
  }

  const activeCount = drivers.filter((d) => d.status === "active").length;
  const inactiveCount = drivers.filter((d) => d.status !== "active").length;
  const rated = drivers.filter((d) => (d.rating_avg ?? 0) > 0);
  const avgRating =
    rated.length > 0
      ? (
          rated.reduce((s, d) => s + (d.rating_avg ?? 0), 0) / rated.length
        ).toFixed(1)
      : "—";

  const kpiItems: KpiItem[] = [
    {
      id: "total",
      label: "បុគ្គលិកសរុប",
      value: total,
      note: viewMode === "drivers" ? "អ្នកបើកបរ" : "បុគ្គលិកទាំងអស់",
      icon: UserRound,
      tone: "accent",
      featured: true,
    },
    {
      id: "active",
      label: "កំពុងធ្វើការ",
      value: activeCount,
      note: total ? `${Math.round((activeCount / total) * 100)}% នៃសរុប` : "0%",
      icon: UserCheck,
      tone: "emerald",
    },
    {
      id: "inactive",
      label: "អសកម្ម / ផ្អាក",
      value: inactiveCount,
      note: "មិនទាន់ធ្វើការ",
      icon: Coffee,
      tone: "amber",
    },
    {
      id: "rating",
      label: "ការវាយតម្លៃមធ្យម",
      value: avgRating,
      note: "ពិន្ទុពី 5",
      icon: Star,
      tone: "blue",
    },
  ];

  return (
    <div className={ui.page}>
      <PageTopBar
        icon={UserRound}
        title="គ្រប់គ្រងអ្នកបើកបរ និងបុគ្គលិក"
        description="បង្កើតគណនីបុគ្គលិក កែប្រែប័ណ្ណបើកបរ តាមដានប្រវត្តិជើងដំណើរ និងកំណត់លេខសម្ងាត់ថ្មី។"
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
              បន្ថែមបុគ្គលិក
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={loadData} />

      <KpiGrid items={kpiItems} loading={loading && drivers.length === 0} />

      <section className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <BreakdownCard
            title="ស្ថានភាពបុគ្គលិក និងតួនាទី"
            subtitle="សមាមាត្រគណនីបើកបរ និងបុគ្គលិក"
            rows={[
              {
                label: "កំពុងធ្វើការ",
                count: activeCount,
                pct: Math.round((activeCount / Math.max(1, drivers.length)) * 100),
                barClass: "bg-emerald-500",
              },
              {
                label: "អសកម្ម ",
                count: drivers.filter((d) => d.status === "inactive").length,
                pct: Math.round((drivers.filter((d) => d.status === "inactive").length / Math.max(1, drivers.length)) * 100),
                barClass: "bg-slate-400",
              },
              {
                label: "ត្រូវបានផ្អាក",
                count: drivers.filter((d) => d.status === "suspended").length,
                pct: Math.round((drivers.filter((d) => d.status === "suspended").length / Math.max(1, drivers.length)) * 100),
                barClass: "bg-red-500",
              },
            ]}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <QuickLinksCard
            title="សង្ខេប & តំណភ្ជាប់"
            stats={[
              {
                label: "អ្នកបើកបរ (DRIVER)",
                value: `${drivers.filter((d) => (d.role || "").toUpperCase() === "DRIVER").length} នាក់`,
                icon: UserRound,
                iconClass: "text-accent",
              },
              {
                label: "ការវាយតម្លៃមធ្យម",
                value: `${avgRating} / 5.0`,
                icon: Star,
                iconClass: "text-amber-500",
              },
              {
                label: "មានប័ណ្ណបើកបរ",
                value: `${drivers.filter((d) => Boolean(d.license_number)).length} នាក់`,
                icon: UserCheck,
                iconClass: "text-emerald-500",
              },
            ]}
            links={[
              { label: "យានជំនិះ", href: "/buses", icon: Bus },
              { label: "ជើងដំណើរ", href: "/trips", icon: CalendarClock, primary: true },
            ]}
          />
        </div>
      </section>

      <DataCard
        toolbar={
          <>
            <div className="flex flex-wrap items-center gap-3">
              <div className={ui.pillGroup}>
                <button
                  type="button"
                  onClick={() => setViewMode("drivers")}
                  className={
                    viewMode === "drivers" ? ui.pillActive : ui.pillIdle
                  }
                >
                  អ្នកបើកបរ (Drivers)
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("staff")}
                  className={viewMode === "staff" ? ui.pillActive : ui.pillIdle}
                >
                  បុគ្គលិកទាំងអស់ (Staff)
                </button>
              </div>
              <div className="relative min-w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ស្វែងរកឈ្មោះ, លេខទូរស័ព្ទ, ឬប័ណ្ណ..."
                  className={ui.searchInput}
                />
              </div>
            </div>
            <p className="text-xs text-muted">
              សរុប <span className="font-semibold text-ink">{filtered.length}</span> បុគ្គលិក
            </p>
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b border-line bg-surface/60">
              <tr>
                <th className={ui.th}>បុគ្គលិក</th>
                <th className={ui.th}>តួនាទី</th>
                <th className={ui.th}>លេខប័ណ្ណ / ផុតកំណត់</th>
                <th className={ui.th}>អ៊ីម៉ែល</th>
                <th className={ui.th}>ការវាយតម្លៃ</th>
                <th className={ui.th}>ស្ថានភាព</th>
                <th className={ui.th}>សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-xs text-muted">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-accent" />
                      កំពុងទាញយកទិន្នន័យ...
                    </span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-xs text-muted">
                    មិនទាន់មានទិន្នន័យបុគ្គលិកទេ
                  </td>
                </tr>
              ) : (
                filtered.map((d) => {
                  const fullName = `${d.first_name} ${d.last_name}`.trim();
                  const expiry = d.license_expiry
                    ? formatDateTime(d.license_expiry).date
                    : "—";
                  return (
                    <tr key={d.staff_id} className={ui.tr}>
                      <td className={ui.td}>
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                            {getInitials(d.first_name, d.last_name)}
                          </span>
                          <div>
                            <p className="font-semibold text-ink">{fullName}</p>
                            <p className="text-xs text-accent">
                              {d.phone_number}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className={`${ui.td} text-xs font-semibold uppercase text-ink`}>
                        {d.role}
                      </td>
                      <td className={ui.td}>
                        <p className="font-mono text-xs font-semibold text-ink">
                          {d.license_number || "—"}
                        </p>
                        <p className="text-xs text-muted">ផុត: {expiry}</p>
                      </td>
                      <td className={`${ui.td} text-xs text-muted`}>
                        {d.email}
                      </td>
                      <td className={ui.td}>
                        <StarRating rating={d.rating_avg ?? 0} />
                      </td>
                      <td className={ui.td}>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                            STATUS_CLASS[d.status] || "bg-slate-100 text-muted"
                          )}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {STATUS_LABEL[d.status] || d.status}
                        </span>
                      </td>
                      <td className={ui.td}>
                        <div className="flex items-center gap-1">
                          {(d.role || "").toUpperCase() === "DRIVER" && (
                            <button
                              type="button"
                              onClick={() => openHistory(d)}
                              title="ប្រវត្តិជើងដំណើរ"
                              className={ui.iconBtn}
                            >
                              <History className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(d)}
                            title="កែប្រែ"
                            className={ui.iconBtn}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResetPassword(d)}
                            title="កំណត់លេខសម្ងាត់ថ្មី"
                            className={ui.iconBtn}
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>
                          <select
                            value={d.status}
                            onChange={(e) =>
                              handleStatusChange(
                                d.staff_id,
                                e.target.value as AccountStatus
                              )
                            }
                            className="rounded-lg border border-line bg-white px-2 py-1 text-xs text-ink"
                          >
                            <option value="active">សកម្ម</option>
                            <option value="inactive">អសកម្ម</option>
                            <option value="suspended">ផ្អាក</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </DataCard>

      {/* Create / Edit Staff Modal */}
      <ModalShell
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setFormError("");
        }}
        title={
          editingStaff ? "កែប្រែព័ត៌មានបុគ្គលិក" : "បន្ថែមបុគ្គលិកថ្មី"
        }
        error={formError}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={ui.label}>នាមខ្លួន</label>
              <input
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={ui.input}
              />
            </div>
            <div>
              <label className={ui.label}>នាមត្រកូល</label>
              <input
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={ui.input}
              />
            </div>
          </div>
          <div>
            <label className={ui.label}>អ៊ីម៉ែល</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={ui.input}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={ui.label}>លេខទូរស័ព្ទ</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="012334343"
                className={ui.input}
              />
            </div>
            <div>
              <label className={ui.label}>តួនាទី</label>
              <select
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as "DRIVER" | "STAFF" | "ADMIN")
                }
                className={ui.input}
              >
                <option value="DRIVER">DRIVER (អ្នកបើកបរ)</option>
                <option value="STAFF">STAFF (បុគ្គលិក)</option>
                {editingStaff && <option value="ADMIN">ADMIN</option>}
              </select>
            </div>
          </div>
          <div>
            <label className={ui.label}>ថ្ងៃកំណើត</label>
            <input
              type="date"
              value={birthday}
              onChange={(e) => setBirthday(e.target.value)}
              className={ui.input}
            />
          </div>
          {!editingStaff && (
            <div>
              <label className={ui.label}>លេខសម្ងាត់</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={ui.input}
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={ui.label}>លេខប័ណ្ណបើកបរ</label>
              <input
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className={ui.input}
              />
            </div>
            <div>
              <label className={ui.label}>ថ្ងៃផុតកំណត់</label>
              <input
                type="date"
                value={licenseExpiry}
                onChange={(e) => setLicenseExpiry(e.target.value)}
                className={ui.input}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                setFormError("");
              }}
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

      {/* Driver Trip History Modal */}
      <ModalShell
        open={Boolean(historyDriver)}
        onClose={() => setHistoryDriver(null)}
        title={
          historyDriver
            ? `ប្រវត្តិជើងដំណើរ · ${historyDriver.first_name} ${historyDriver.last_name}`
            : ""
        }
        subtitle="ជើងដំណើរដែលបានបញ្ចូលក្នុងប្រព័ន្ធ"
        maxWidth="lg"
      >
        {historyLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
            កំពុងទាញយកប្រវត្តិ...
          </div>
        ) : historyTrips.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted">
            មិនទាន់មានប្រវត្តិជើងដំណើរទេ
          </p>
        ) : (
          <div className="max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
            {historyTrips.map((t) => (
              <div
                key={t.trip_id}
                className="flex items-center justify-between px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-ink">
                    #TRP-{t.trip_id} · Route #{t.route_id}
                  </p>
                  <p className="text-xs text-muted">
                    {formatDateTime(t.departure_datetime).date}{" "}
                    {formatDateTime(t.departure_datetime).time}
                  </p>
                </div>
                <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-ink">
                  {t.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </ModalShell>
    </div>
  );
}
