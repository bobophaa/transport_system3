"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Plus,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import PageTopBar from "@/components/ui/PageTopBar";
import KpiGrid, { type KpiItem } from "@/components/ui/KpiGrid";
import { BreakdownCard, QuickLinksCard } from "@/components/ui/PageInsights";
import ModalShell from "@/components/ui/ModalShell";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { ui } from "@/components/ui/uiClasses";
import { Ticket, BarChart2 } from "lucide-react";
import PassengerTable from "@/components/passengers/PassengerTable";
import {
  createPassenger,
  deletePassenger,
  getPassengers,
} from "@/services/passengers";
import { getApiErrorMessage } from "@/services/api";
import { useToast } from "@/components/ui/ToastProvider";
import type { ApiPassenger } from "@/types/api";

const PAGE_SIZE = 20;

export default function PassengersPage() {
  const { toast } = useToast();
  const [passengers, setPassengers] = useState<ApiPassenger[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER">("MALE");
  const [birthday, setBirthday] = useState("");
  const [nationality, setNationality] = useState("Cambodian");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getPassengers({ page, per_page: PAGE_SIZE });
      setPassengers(res.data);
      setTotal(res.meta?.total ?? res.data.length);
      setTotalPages(Math.max(1, res.meta?.total_pages ?? 1));
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await createPassenger({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        phone_number: phone.trim(),
        password,
        gender,
        birthday: birthday || undefined,
        nationality: nationality.trim() || "Cambodian",
      });
      setShowModal(false);
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setBirthday("");
      toast.success("បន្ថែមអ្នកដំណើរថ្មីដោយជោគជ័យ");
      await loadData();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    setError("");
    try {
      await deletePassenger(id);
      toast.success("បានលុបអ្នកដំណើរដោយជោគជ័យ");
      await loadData();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    }
  }

  const kpiItems: KpiItem[] = useMemo(() => {
    const active = passengers.filter((p) => p.status === "active").length;
    const inactive = passengers.filter((p) => p.status !== "active").length;
    const activePct = passengers.length
      ? ((active / passengers.length) * 100).toFixed(1)
      : "0";
    const inactivePct = passengers.length
      ? ((inactive / passengers.length) * 100).toFixed(1)
      : "0";

    return [
      {
        id: "total",
        label: "អ្នកដំណើរសរុប",
        value: total.toLocaleString("en-US"),
        note: "គណនីក្នុងប្រព័ន្ធ",
        icon: Users,
        tone: "accent",
        featured: true,
      },
      {
        id: "active",
        label: "គណនីសកម្ម",
        value: active.toLocaleString("en-US"),
        note: `${activePct}% ក្នុងទំព័រនេះ`,
        icon: UserCheck,
        tone: "emerald",
      },
      {
        id: "inactive",
        label: "	គណនីមិនសកម្ម ",
        value: inactive.toLocaleString("en-US"),
        note: `${inactivePct}% ក្នុងទំព័រនេះ`,
        icon: UserX,
        tone: "amber",
      },
      {
        id: "page",
        label: "ទំព័របច្ចុប្បន្ន",
        value: `${page} / ${totalPages}`,
        note: `${passengers.length} នាក់ក្នុងទំព័រនេះ`,
        icon: UserPlus,
        tone: "blue",
      },
    ];
  }, [passengers, total, page, totalPages]);

  return (
    <div className={ui.page}>
      <PageTopBar
        icon={Users}
        title="ការគ្រប់គ្រងអ្នកដំណើរ"
        description="គ្រប់គ្រងគណនីអ្នកដំណើរ ស្វែងរកព័ត៌មានលម្អិត និងតាមដានស្ថានភាពគណនីក្នុងប្រព័ន្ធ។"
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
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className={ui.primaryBtn}
            >
              <Plus className="h-4 w-4" />
              បន្ថែមអ្នកដំណើរ
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={loadData} />

      <KpiGrid items={kpiItems} loading={loading && passengers.length === 0} />

      <section className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <BreakdownCard
            title="ស្ថានភាពគណនីអ្នកដំណើរ"
            subtitle="សមាមាត្រគណនីសកម្ម និងអសកម្មក្នុងទំព័រនេះ"
            rows={[
              {
                label: "គណនីសកម្ម",
                count: passengers.filter((p) => p.status === "active").length,
                pct: Math.round((passengers.filter((p) => p.status === "active").length / Math.max(1, passengers.length)) * 100),
                barClass: "bg-emerald-500",
              },
              {
                label: "ត្រូវបានផ្អាក ",
                count: passengers.filter((p) => p.status === "suspended").length,
                pct: Math.round((passengers.filter((p) => p.status === "suspended").length / Math.max(1, passengers.length)) * 100),
                barClass: "bg-amber-500",
              },
              {
                label: "អសកម្ម",
                count: passengers.filter((p) => p.status !== "active" && p.status !== "suspended").length,
                pct: Math.round((passengers.filter((p) => p.status !== "active" && p.status !== "suspended").length / Math.max(1, passengers.length)) * 100),
                barClass: "bg-slate-400",
              },
            ]}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <QuickLinksCard
            title="សង្ខេប & តំណភ្ជាប់"
            stats={[
              {
                label: "អ្នកដំណើរសរុប",
                value: `${total.toLocaleString("en-US")} នាក់`,
                icon: Users,
                iconClass: "text-accent",
              },
              {
                label: "អត្រាគណនីសកម្ម",
                value: `${passengers.length > 0 ? Math.round((passengers.filter((p) => p.status === "active").length / passengers.length) * 100) : 0}%`,
                icon: UserCheck,
                iconClass: "text-emerald-500",
              },
            ]}
            links={[
              { label: "ការកក់សំបុត្រ", href: "/bookings", icon: Ticket, primary: true },
              { label: "របាយការណ៍", href: "/reports", icon: BarChart2 },
            ]}
          />
        </div>
      </section>

      <PassengerTable
        passengers={passengers}
        total={total}
        loading={loading}
        onDelete={handleDelete}
        footer={
          totalPages > 1 ? (
            <>
              <span>
                ទំព័រ {page} នៃ {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-line p-1.5 transition hover:bg-surface disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-line p-1.5 transition hover:bg-surface disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : undefined
        }
      />

      <ModalShell
        open={showModal}
        onClose={() => setShowModal(false)}
        title="បន្ថែមអ្នកដំណើរ"
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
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
          <div>
            <label className={ui.label}>លេខទូរស័ព្ទ</label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+855..."
              className={ui.input}
            />
          </div>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={ui.label}>ភេទ</label>
              <select
                value={gender}
                onChange={(e) =>
                  setGender(e.target.value as "MALE" | "FEMALE" | "OTHER")
                }
                className={ui.input}
              >
                <option value="MALE">ប្រុស</option>
                <option value="FEMALE">ស្រី</option>
                <option value="OTHER">ផ្សេងៗ</option>
              </select>
            </div>
            <div>
              <label className={ui.label}>សញ្ជាតិ</label>
              <input
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className={ui.input}
              />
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
