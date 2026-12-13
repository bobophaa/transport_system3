"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  CheckCircle,
  Clock,
  DollarSign,
  Ticket,
  ChevronLeft,
  ChevronRight,
  CheckSquare,
  XCircle,
  Loader2,
  Eye,
  Plus,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import PageTopBar from "@/components/ui/PageTopBar";
import KpiGrid, { type KpiItem } from "@/components/ui/KpiGrid";
import DataCard from "@/components/ui/DataCard";
import { BreakdownCard, QuickLinksCard } from "@/components/ui/PageInsights";
import ModalShell from "@/components/ui/ModalShell";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { ui } from "@/components/ui/uiClasses";
import { CalendarClock, Users, BarChart2 } from "lucide-react";
import {
  cancelBooking,
  checkInBooking,
  createBooking,
  getBookingById,
  getBookings,
} from "@/services/bookings";
import {
  getTrips,
  getTripSeats,
  holdTripSeats,
  releaseTripSeatHolds,
} from "@/services/trips";
import { getRouteStations } from "@/services/routes";
import {
  generatePaymentQR,
  getPaymentStatus,
  verifyPayment,
} from "@/services/payments";
import { getApiErrorMessage } from "@/services/api";
import { formatDateTime, getInitials } from "@/lib/format";
import { useToast } from "@/components/ui/ToastProvider";
import type {
  ApiBooking,
  ApiBookingDetails,
  ApiBookingStatus,
  ApiPaymentQRResult,
  ApiPaymentResult,
  ApiStation,
  ApiTrip,
  ApiTripSeat,
} from "@/types/api";

const PAGE_SIZE = 10;

const STATUS_LABEL: Record<ApiBookingStatus, string> = {
  confirmed: "បានបញ្ជាក់",
  pending: "កំពុងរង់ចាំ",
  cancelled: "បានបោះបង់",
  completed: "បានបញ្ចប់",
  expired: "ផុតកំណត់",
};

const STATUS_CLASS: Record<ApiBookingStatus, string> = {
  confirmed: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  cancelled: "bg-red-50 text-red-600",
  completed: "bg-blue-50 text-blue-700",
  expired: "bg-slate-100 text-muted",
};

const TABS: Array<{ value: "all" | ApiBookingStatus; label: string }> = [
  { value: "all", label: "ទាំងអស់" },
  { value: "confirmed", label: "បានបញ្ជាក់" },
  { value: "pending", label: "កំពុងរង់ចាំ" },
  { value: "completed", label: "បានបញ្ចប់" },
  { value: "cancelled", label: "បានបោះបង់" },
];

export default function BookingsPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<ApiBooking[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState<"all" | ApiBookingStatus>("all");
  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [tripFilter, setTripFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState<number | null>(null);

  const [detail, setDetail] = useState<ApiBookingDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [trips, setTrips] = useState<ApiTrip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState("");
  const [tripSeats, setTripSeats] = useState<ApiTripSeat[]>([]);
  const [routeStations, setRouteStations] = useState<ApiStation[]>([]);
  const [boardingStopId, setBoardingStopId] = useState("");
  const [dropoffStopId, setDropoffStopId] = useState("");
  const [selectedSeatIds, setSelectedSeatIds] = useState<number[]>([]);
  const [holdMsg, setHoldMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [qrResult, setQrResult] = useState<ApiPaymentQRResult | null>(null);
  const [paymentResult, setPaymentResult] = useState<ApiPaymentResult | null>(null);
  const [tranIdInput, setTranIdInput] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getBookings({
        page,
        per_page: PAGE_SIZE,
        status: activeTab === "all" ? undefined : activeTab,
        booking_code: query.trim() || undefined,
        date: dateFilter || undefined,
        trip_id: tripFilter ? Number(tripFilter) : undefined,
      });
      setBookings(res.data);
      setTotal(res.meta?.total ?? res.data.length);
      setTotalPages(Math.max(1, res.meta?.total_pages ?? 1));
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, activeTab, query, dateFilter, tripFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter(
      (b) =>
        b.booking_code.toLowerCase().includes(q) ||
        b.passenger_name.toLowerCase().includes(q) ||
        b.passenger_phone.includes(q)
    );
  }, [bookings, query]);

  async function handleCheckIn(b: ApiBooking) {
    setActionBusy(b.booking_id);
    setError("");
    try {
      await checkInBooking(b.booking_code);
      toast.success(`Check-in ការកក់ ${b.booking_code} ដោយជោគជ័យ`);
      await loadBookings();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setActionBusy(null);
    }
  }

  async function handleCancel(b: ApiBooking) {
    const reason = window.prompt("សូមបញ្ចូលមូលហេតុនៃការបោះបង់:", "Admin cancelled");
    if (!reason) return;
    setActionBusy(b.booking_id);
    setError("");
    try {
      await cancelBooking(b.booking_id, reason);
      toast.success(`បានបោះបង់ការកក់ ${b.booking_code}`);
      await loadBookings();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setActionBusy(null);
    }
  }

  async function openDetail(id: number) {
    setDetailLoading(true);
    setDetail(null);
    try {
      setDetail(await getBookingById(id));
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  }

  async function loadTripContext(trip: ApiTrip) {
    const [seats, stations] = await Promise.all([
      getTripSeats(trip.trip_id),
      getRouteStations(trip.route_id).catch(() => [] as ApiStation[]),
    ]);
    setTripSeats(seats);
    setRouteStations(stations);
    setBoardingStopId("");
    setDropoffStopId("");
  }

  async function openCreateModal() {
    setShowCreate(true);
    setFormError("");
    setHoldMsg("");
    setSelectedSeatIds([]);
    try {
      const res = await getTrips({ page: 1, per_page: 50, status: "scheduled" });
      setTrips(res.data);
      if (res.data[0]) {
        setSelectedTripId(String(res.data[0].trip_id));
        await loadTripContext(res.data[0]);
      }
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    }
  }

  async function handleTripChange(idStr: string) {
    setSelectedTripId(idStr);
    setSelectedSeatIds([]);
    setHoldMsg("");
    const trip = trips.find((t) => String(t.trip_id) === idStr);
    if (!trip) return;
    try {
      await loadTripContext(trip);
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    }
  }

  function toggleSeat(seatId: number) {
    setSelectedSeatIds((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId]
    );
  }

  async function handleHoldSeats() {
    if (!selectedTripId || selectedSeatIds.length === 0) return;
    setFormError("");
    setHoldMsg("");
    try {
      const res = await holdTripSeats(Number(selectedTripId), selectedSeatIds);
      const msg = `បានរក្សាទុក ${res.seat_ids.length} កៅអីរហូតដល់ ${formatDateTime(res.expires_at).time}`;
      setHoldMsg(msg);
      toast.success(msg);
      setTripSeats(await getTripSeats(Number(selectedTripId)));
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setFormError(msg);
      toast.error(msg);
    }
  }

  async function handleReleaseSeats() {
    if (!selectedTripId) return;
    setFormError("");
    setHoldMsg("");
    try {
      await releaseTripSeatHolds(Number(selectedTripId));
      const msg = "បានដោះលែងកៅអីដែលបានរក្សាទុក";
      setHoldMsg(msg);
      toast.info(msg);
      setTripSeats(await getTripSeats(Number(selectedTripId)));
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setFormError(msg);
      toast.error(msg);
    }
  }

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTripId || selectedSeatIds.length === 0) {
      const msg = "សូមជ្រើសរើសជើងដំណើរ និងកៅអីយ៉ាងតិច ១";
      setFormError(msg);
      toast.warning(msg);
      return;
    }
    setSubmitting(true);
    setFormError("");
    try {
      await createBooking({
        trip_id: Number(selectedTripId),
        seat_ids: selectedSeatIds,
        boarding_stop_id: boardingStopId ? Number(boardingStopId) : undefined,
        dropoff_stop_id: dropoffStopId ? Number(dropoffStopId) : undefined,
      });
      setShowCreate(false);
      toast.success("បង្កើតការកក់សំបុត្រដោយជោគជ័យ");
      await loadBookings();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGenerateQR(bookingId: number) {
    setShowPaymentModal(true);
    setQrResult(null);
    setPaymentResult(null);
    setPaymentError("");
    setPaymentLoading(true);
    try {
      const res = await generatePaymentQR(bookingId);
      setQrResult(res);
      setPaymentResult(res.payment);
      setTranIdInput(res.payment.transaction_ref);
      toast.success("បានបង្កើត ABA KHQR ដោយជោគជ័យ");
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setPaymentError(msg);
      toast.error(msg);
    } finally {
      setPaymentLoading(false);
    }
  }

  async function handleCheckPayment() {
    if (!tranIdInput.trim()) return;
    setPaymentError("");
    setPaymentLoading(true);
    try {
      const res = await getPaymentStatus(tranIdInput.trim());
      setPaymentResult(res);
      toast.info(`ស្ថានភាពប្រតិបត្តិការ: ${res.payment_status}`);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setPaymentError(msg);
      toast.error(msg);
    } finally {
      setPaymentLoading(false);
    }
  }

  async function handleVerifyPayment() {
    if (!tranIdInput.trim()) return;
    setPaymentError("");
    setPaymentLoading(true);
    try {
      const res = await verifyPayment(tranIdInput.trim());
      setPaymentResult(res);
      toast.success(`ផ្ទៀងផ្ទាត់ការទូទាត់: ${res.payment_status}`);
      await loadBookings();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setPaymentError(msg);
      toast.error(msg);
    } finally {
      setPaymentLoading(false);
    }
  }

  const kpiItems: KpiItem[] = useMemo(() => {
    const confirmed = bookings.filter((b) => b.booking_status === "confirmed").length;
    const pending = bookings.filter((b) => b.booking_status === "pending").length;
    const revenue = bookings
      .filter((b) => b.booking_status !== "cancelled" && b.booking_status !== "expired")
      .reduce((s, b) => s + (b.total_amount || 0), 0);

    return [
      {
        id: "revenue",
        label: "ចំណូល (ទំព័រនេះ)",
        value: `$${revenue.toLocaleString("en-US")}`,
        note: "ពីការកក់សកម្ម",
        icon: DollarSign,
        tone: "accent",
        featured: true,
      },
      {
        id: "total",
        label: "ការកក់សរុប",
        value: total.toLocaleString("en-US"),
        note: "កំណត់ត្រាក្នុងប្រព័ន្ធ",
        icon: Ticket,
        tone: "blue",
      },
      {
        id: "confirmed",
        label: "បានបញ្ជាក់",
        value: confirmed.toLocaleString("en-US"),
        note: "សំបុត្របានបញ្ជាក់",
        icon: CheckCircle,
        tone: "emerald",
      },
      {
        id: "pending",
        label: "កំពុងរង់ចាំ",
        value: pending.toLocaleString("en-US"),
        note: "រង់ចាំការទូទាត់",
        icon: Clock,
        tone: "amber",
      },
    ];
  }, [bookings, total]);

  return (
    <div className={ui.page}>
      <PageTopBar
        icon={Ticket}
        title="ការគ្រប់គ្រងការកក់សំបុត្រ"
        description="តាមដានការកក់សំបុត្រ Check-in អ្នកដំណើរ និងផ្ទៀងផ្ទាត់ការទូទាត់ ABA KHQR។"
        actions={
          <>
            <button
              type="button"
              onClick={loadBookings}
              disabled={loading}
              className={ui.secondaryBtn}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
             បង្ហាញទិន្នន័យថ្មី
            </button>
            <button
              type="button"
              onClick={() => {
                setQrResult(null);
                setPaymentResult(null);
                setPaymentError("");
                setTranIdInput("");
                setShowPaymentModal(true);
              }}
              className={ui.secondaryBtn}
            >
              <QrCode className="h-4 w-4" />
              ផ្ទៀងផ្ទាត់ KHQR
            </button>
            <button type="button" onClick={openCreateModal} className={ui.primaryBtn}>
              <Plus className="h-4 w-4" />
              បន្ថែមការកក់
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={loadBookings} />

      <KpiGrid items={kpiItems} loading={loading && bookings.length === 0} />

      <section className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <BreakdownCard
            title="ការវិភាគស្ថានភាពការកក់"
            subtitle="សមាមាត្រនៃការកក់ក្នុងទំព័របច្ចុប្បន្ន"
            rows={[
              {
                label: "បានបញ្ជាក់",
                count: bookings.filter((b) => b.booking_status === "confirmed").length,
                pct: Math.round((bookings.filter((b) => b.booking_status === "confirmed").length / Math.max(1, bookings.length)) * 100),
                barClass: "bg-emerald-500",
              },
              {
                label: "កំពុងរង់ចាំ ",
                count: bookings.filter((b) => b.booking_status === "pending").length,
                pct: Math.round((bookings.filter((b) => b.booking_status === "pending").length / Math.max(1, bookings.length)) * 100),
                barClass: "bg-amber-500",
              },
              {
                label: "បានបញ្ចប់ ",
                count: bookings.filter((b) => b.booking_status === "completed").length,
                pct: Math.round((bookings.filter((b) => b.booking_status === "completed").length / Math.max(1, bookings.length)) * 100),
                barClass: "bg-blue-500",
              },
              {
                label: "បានបោះបង់ / ផុតកំណត់",
                count: bookings.filter((b) => b.booking_status === "cancelled" || b.booking_status === "expired").length,
                pct: Math.round((bookings.filter((b) => b.booking_status === "cancelled" || b.booking_status === "expired").length / Math.max(1, bookings.length)) * 100),
                barClass: "bg-red-500",
              },
            ]}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <QuickLinksCard
            title="សង្ខេប & ទំនាក់ទំនង"
            stats={[
              {
                label: "ទឹកប្រាក់មធ្យមក្នុង ១ កក់",
                value: `$${bookings.length > 0 ? Math.round(bookings.reduce((s, b) => s + (b.total_amount || 0), 0) / bookings.length) : 0}`,
                icon: DollarSign,
                iconClass: "text-accent",
              },
              {
                label: "អត្រាបញ្ជាក់ការកក់",
                value: `${bookings.length > 0 ? Math.round((bookings.filter((b) => b.booking_status === "confirmed" || b.booking_status === "completed").length / bookings.length) * 100) : 0}%`,
                icon: CheckCircle,
                iconClass: "text-emerald-500",
              },
              {
                label: "រង់ចាំទូទាត់ KHQR",
                value: `${bookings.filter((b) => b.booking_status === "pending").length} កក់`,
                icon: QrCode,
                iconClass: "text-blue-500",
              },
            ]}
            links={[
              { label: "ជើងដំណើរ", href: "/trips", icon: CalendarClock },
              { label: "អ្នកដំណើរ", href: "/passengers", icon: Users },
              { label: "របាយការណ៍", href: "/reports", icon: BarChart2, primary: true },
              { label: "ផ្ទាំងគ្រប់គ្រង", href: "/dashboard", icon: Ticket },
            ]}
          />
        </div>
      </section>

      <DataCard
        toolbar={
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="ស្វែងរកលេខកូដ ឬឈ្មោះ..."
                  className={ui.searchInput}
                />
              </div>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by departure date"
                className={ui.select}
              />
              <input
                type="number"
                min={1}
                value={tripFilter}
                onChange={(e) => {
                  setTripFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="Trip ID"
                className="w-24 rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-accent"
              />
            </div>

            <div className={ui.pillGroup}>
              {TABS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.value);
                    setPage(1);
                  }}
                  className={activeTab === t.value ? ui.pillActive : ui.pillIdle}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </>
        }
        footer={
          <>
            <p>
              ទំព័រ {page} នៃ {totalPages} · សរុប {total} លទ្ធផល
            </p>
            <nav className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-line p-1.5 transition hover:bg-surface disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="rounded-lg border border-line p-1.5 transition hover:bg-surface disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-line bg-surface/60">
              <tr>
                <th className={ui.th}>លេខកូដកក់</th>
                <th className={ui.th}>អ្នកដំណើរ</th>
                <th className={ui.th}>លេខជើង</th>
                <th className={ui.th}>កាលបរិច្ឆេទ</th>
                <th className={ui.th}>ថ្លៃ</th>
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
                    រកមិនឃើញការកក់ណាមួយទេ
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const { date, time } = formatDateTime(b.booking_date);
                  const busy = actionBusy === b.booking_id;
                  return (
                    <tr key={b.booking_id} className={ui.tr}>
                      <td className={`${ui.td} font-mono text-xs font-semibold text-ink`}>
                        {b.booking_code}
                      </td>
                      <td className={ui.td}>
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                            {getInitials(b.passenger_name)}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-ink">
                              {b.passenger_name}
                            </p>
                            <p className="text-xs text-muted">{b.passenger_phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`${ui.td} text-xs font-semibold text-ink`}>
                        Trip #{b.trip_id}
                      </td>
                      <td className={ui.td}>
                        <p className="text-sm text-ink">{date}</p>
                        <p className="text-xs text-muted">{time}</p>
                      </td>
                      <td className={`${ui.td} font-bold text-accent tabular-nums`}>
                        ${b.total_amount}
                      </td>
                      <td className={ui.td}>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                            STATUS_CLASS[b.booking_status] || "bg-slate-100 text-muted"
                          )}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {STATUS_LABEL[b.booking_status] || b.booking_status}
                        </span>
                      </td>
                      <td className={ui.td}>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDetail(b.booking_id)}
                            title="មើលលម្អិត"
                            className={ui.iconBtn}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {b.booking_status === "pending" && (
                            <button
                              type="button"
                              onClick={() => handleGenerateQR(b.booking_id)}
                              title="ABA KHQR"
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                            >
                              <QrCode className="h-3.5 w-3.5" /> QR
                            </button>
                          )}
                          {b.booking_status === "confirmed" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCheckIn(b)}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <CheckSquare className="h-3.5 w-3.5" /> Check-in
                            </button>
                          )}
                          {(b.booking_status === "pending" ||
                            b.booking_status === "confirmed") && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCancel(b)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" /> បោះបង់
                            </button>
                          )}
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

      {/* Booking Detail Modal */}
      <ModalShell
        open={Boolean(detail || detailLoading)}
        onClose={() => setDetail(null)}
        title="ព័ត៌មានលម្អិតការកក់"
      >
        {detailLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent" /> កំពុងទាញយក...
          </div>
        ) : (
          detail && (
            <div className="space-y-4 text-sm">
              <div className="space-y-1.5 rounded-xl bg-surface p-3.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">លេខកូដ:</span>
                  <span className="font-mono font-bold text-ink">
                    {detail.booking.booking_code}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">អ្នកដំណើរ:</span>
                  <span className="font-semibold text-ink">
                    {detail.booking.passenger_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">ទូរស័ព្ទ:</span>
                  <span className="text-ink">{detail.booking.passenger_phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">សរុបទឹកប្រាក់:</span>
                  <span className="font-bold text-accent">
                    ${detail.booking.total_amount}
                  </span>
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold text-muted">
                  កៅអីដែលបានកក់ ({detail.seats.length})
                </p>
                <div className="space-y-1.5">
                  {detail.seats.map((s) => (
                    <div
                      key={s.trip_seat_id}
                      className="flex items-center justify-between rounded-xl border border-line px-3.5 py-2 text-xs"
                    >
                      <span className="font-semibold text-ink">
                        កៅអី {s.seat_number}
                      </span>
                      <span className="text-muted">
                        ${s.price} {s.checked_in_at ? "✅ Checked-in" : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        )}
      </ModalShell>

      {/* Create Booking Modal */}
      <ModalShell
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="បន្ថែមការកក់ថ្មី"
        error={formError}
        maxWidth="lg"
      >
        {holdMsg && (
          <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
            {holdMsg}
          </div>
        )}
        <form onSubmit={handleCreateBooking} className="space-y-4">
          <div>
            <label className={ui.label}>ជ្រើសរើសជើងដំណើរ</label>
            <select
              value={selectedTripId}
              onChange={(e) => handleTripChange(e.target.value)}
              className={ui.input}
            >
              {trips.map((t) => (
                <option key={t.trip_id} value={t.trip_id}>
                  #TRP-{t.trip_id} · Route #{t.route_id} (
                  {formatDateTime(t.departure_datetime).date}) · ${t.final_price}
                </option>
              ))}
            </select>
          </div>
          {routeStations.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={ui.label}>ស្ថានីយ៍ឡើងឡាន</label>
                <select
                  value={boardingStopId}
                  onChange={(e) => setBoardingStopId(e.target.value)}
                  className={ui.input}
                >
                  <option value="">លំនាំដើម</option>
                  {routeStations.map((st) => (
                    <option key={st.station_id} value={st.station_id}>
                      {st.stop_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={ui.label}>ស្ថានីយ៍ចុះឡាន</label>
                <select
                  value={dropoffStopId}
                  onChange={(e) => setDropoffStopId(e.target.value)}
                  className={ui.input}
                >
                  <option value="">លំនាំដើម</option>
                  {routeStations.map((st) => (
                    <option key={st.station_id} value={st.station_id}>
                      {st.stop_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-muted">
                ជ្រើសរើសកៅអីទំនេរ ({selectedSeatIds.length} បានជ្រើស)
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleHoldSeats}
                  disabled={selectedSeatIds.length === 0}
                  className="text-xs font-semibold text-amber-600 hover:underline disabled:opacity-40"
                >
                  រក្សាទុក (Hold)
                </button>
                <button
                  type="button"
                  onClick={handleReleaseSeats}
                  className="text-xs font-semibold text-muted hover:underline"
                >
                  ដោះលែង
                </button>
              </div>
            </div>
            <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto p-1">
              {tripSeats.map((s) => {
                const available = s.status === "available";
                const picked = selectedSeatIds.includes(s.seat_id);
                return (
                  <button
                    key={s.trip_seat_id}
                    type="button"
                    disabled={!available}
                    onClick={() => toggleSeat(s.seat_id)}
                    className={cn(
                      "rounded-lg border px-2 py-2 text-xs font-semibold transition-colors",
                      picked
                        ? "border-accent bg-accent text-white"
                        : available
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "cursor-not-allowed border-line bg-slate-100 text-muted opacity-50"
                    )}
                  >
                    {s.seat_number}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className={ui.secondaryBtn}
            >
              បោះបង់
            </button>
            <button type="submit" disabled={submitting} className={ui.primaryBtn}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              បង្កើតការកក់
            </button>
          </div>
        </form>
      </ModalShell>

      {/* ABA KHQR Modal */}
      <ModalShell
        open={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        title="ការទូទាត់ ABA KHQR"
        error={paymentError}
      >
        {paymentLoading && !qrResult && !paymentResult && (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent" /> កំពុងដំណើរការ...
          </div>
        )}

        {qrResult?.qr_image && (
          <div className="mb-4 flex flex-col items-center rounded-xl border border-line bg-surface p-4">
            <img
              src={qrResult.qr_image}
              alt="ABA KHQR"
              className="h-48 w-48 rounded-lg bg-white p-2"
            />
            {qrResult.abapay_deeplink && (
              <a
                href={qrResult.abapay_deeplink}
                target="_blank"
                rel="noreferrer"
                className="mt-2 text-xs font-semibold text-accent hover:underline"
              >
                បើកក្នុង ABA Mobile
              </a>
            )}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className={ui.label}>លេខប្រតិបត្តិការ (Transaction ID)</label>
            <div className="flex gap-2">
              <input
                value={tranIdInput}
                onChange={(e) => setTranIdInput(e.target.value)}
                placeholder="5E6D56A5F251286D03C1"
                className={`${ui.input} font-mono text-xs`}
              />
              <button
                type="button"
                disabled={paymentLoading || !tranIdInput.trim()}
                onClick={handleCheckPayment}
                className={ui.secondaryBtn}
              >
                ពិនិត្យ
              </button>
            </div>
          </div>

          {paymentResult && (
            <div className="space-y-1 rounded-xl border border-line bg-surface p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-muted">Transaction Ref:</span>
                <span className="font-mono font-semibold text-ink">
                  {paymentResult.transaction_ref}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">ចំនួនទឹកប្រាក់:</span>
                <span className="font-bold text-ink">
                  {paymentResult.amount} {paymentResult.currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">ស្ថានភាព:</span>
                <span className="font-bold text-accent">
                  {paymentResult.payment_status}
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowPaymentModal(false)}
              className={ui.secondaryBtn}
            >
              បិទ
            </button>
            <button
              type="button"
              disabled={paymentLoading || !tranIdInput.trim()}
              onClick={handleVerifyPayment}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" /> ផ្ទៀងផ្ទាត់ជាមួយ ABA
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
