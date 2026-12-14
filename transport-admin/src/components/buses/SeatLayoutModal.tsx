"use client";

import { useMemo, useState } from "react";
import {
  Armchair,
  Check,
  CheckCircle2,
  DoorOpen,
  Info,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import ModalShell from "@/components/ui/ModalShell";
import { ui } from "@/components/ui/uiClasses";
import { cn } from "@/lib/utils";
import type { ApiVehicle, ApiVehicleSeat } from "@/types/api";

interface SeatEditorState {
  mode: "edit" | "create";
  seatId?: number;
  seatNumber: string;
  row: string;
  col: string;
}

interface SeatLayoutModalProps {
  vehicle: ApiVehicle | null;
  vehicleTypeName?: string;
  seats: ApiVehicleSeat[];
  loading: boolean;
  submitting: boolean;
  savingSeat: boolean;
  deletingSeatId: number | null;
  error: string;
  rowsInput: string;
  colsInput: string;
  onRowsChange: (value: string) => void;
  onColsChange: (value: string) => void;
  onGenerate: (e: React.FormEvent) => void;
  onCreateSeat: (payload: {
    seat_number: string;
    seat_row: number;
    seat_column: number;
  }) => Promise<boolean>;
  onUpdateSeat: (
    seatId: number,
    payload: { seat_number: string; seat_row: number; seat_column: number }
  ) => Promise<boolean>;
  onBulkUpdateSeats: (
    updates: Array<{
      seatId: number;
      seat_number: string;
      seat_row: number;
      seat_column: number;
    }>
  ) => Promise<boolean>;
  onDeleteSeat: (seatId: number) => void;
  onClose: () => void;
}

const SEAT_PRESETS = [
  { id: "vip-24", label: "VIP 1+2", rows: 8, cols: 3 },
  { id: "std-40", label: "ធម្មតា 2+2", rows: 10, cols: 4 },
  { id: "coach-44", label: "រថយន្តធំ 2+2", rows: 11, cols: 4 },
  { id: "van-15", label: "វ៉ែន 2+1", rows: 5, cols: 3 },
] as const;

function colIndexToLetter(index: number): string {
  // 1-based -> A, B, C...
  let n = Math.max(1, index);
  let label = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    n = Math.floor((n - 1) / 26);
  }
  return label;
}

function parseSeatCoords(seat: ApiVehicleSeat): { row: number; col: number } {
  const hasRow = Number.isFinite(seat.seat_row) && seat.seat_row >= 0;
  const hasCol = Number.isFinite(seat.seat_column) && seat.seat_column >= 0;
  if (hasRow && hasCol) {
    return { row: seat.seat_row, col: seat.seat_column };
  }

  const match = seat.seat_number.trim().match(/^(\d+)([A-Za-z]+)$/);
  if (match) {
    const row = parseInt(match[1], 10);
    const letters = match[2].toUpperCase();
    let col = 0;
    for (let i = 0; i < letters.length; i++) {
      col = col * 26 + (letters.charCodeAt(i) - 64);
    }
    return { row, col };
  }

  return { row: 1, col: 1 };
}

function clampInt(raw: string, min: number, max: number, fallback: number): number {
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function SteeringWheelIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.2" />
      <path d="M12 3v6.8" />
      <path d="M5.2 15.8l4.9-2.8" />
      <path d="M18.8 15.8l-4.9-2.8" />
    </svg>
  );
}

export default function SeatLayoutModal({
  vehicle,
  vehicleTypeName,
  seats,
  loading,
  submitting,
  savingSeat,
  deletingSeatId,
  error,
  rowsInput,
  colsInput,
  onRowsChange,
  onColsChange,
  onGenerate,
  onCreateSeat,
  onUpdateSeat,
  onBulkUpdateSeats,
  onDeleteSeat,
  onClose,
}: SeatLayoutModalProps) {
  const [threeColSplit, setThreeColSplit] = useState<"1+2" | "2+1">("1+2");
  const [seatEditor, setSeatEditor] = useState<SeatEditorState | null>(null);
  const [bulkEditMode, setBulkEditMode] = useState(false);
  const [bulkDrafts, setBulkDrafts] = useState<Record<number, string>>({});

  function openEditSeat(seat: ApiVehicleSeat) {
    setBulkEditMode(false);
    setSeatEditor({
      mode: "edit",
      seatId: seat.seat_id,
      seatNumber: seat.seat_number,
      row: String(seat.seat_row),
      col: String(seat.seat_column),
    });
  }

  function openCreateSeat(row: number, col: number, suggestedNumber: string) {
    setBulkEditMode(false);
    setSeatEditor({
      mode: "create",
      seatNumber: suggestedNumber,
      row: String(row),
      col: String(col),
    });
  }

  function enterBulkEdit() {
    setSeatEditor(null);
    const drafts: Record<number, string> = {};
    for (const s of seats) drafts[s.seat_id] = s.seat_number;
    setBulkDrafts(drafts);
    setBulkEditMode(true);
  }

  const changedBulkUpdates = useMemo(() => {
    if (!bulkEditMode) return [];
    return seats
      .map((s) => {
        const nextNum = (bulkDrafts[s.seat_id] ?? s.seat_number).trim();
        if (!nextNum || nextNum === s.seat_number) return null;
        return {
          seatId: s.seat_id,
          seat_number: nextNum,
          seat_row: s.seat_row,
          seat_column: s.seat_column,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [bulkEditMode, seats, bulkDrafts]);

  async function handleSeatEditorSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!seatEditor) return;
    const seatNumber = seatEditor.seatNumber.trim();
    const seatRow = Number(seatEditor.row);
    const seatCol = Number(seatEditor.col);
    if (!seatNumber || !Number.isFinite(seatRow) || !Number.isFinite(seatCol)) {
      return;
    }

    const ok =
      seatEditor.mode === "edit" && seatEditor.seatId != null
        ? await onUpdateSeat(seatEditor.seatId, {
            seat_number: seatNumber,
            seat_row: seatRow,
            seat_column: seatCol,
          })
        : await onCreateSeat({
            seat_number: seatNumber,
            seat_row: seatRow,
            seat_column: seatCol,
          });

    if (ok) {
      setSeatEditor(null);
    }
  }

  async function handleBulkSave() {
    if (changedBulkUpdates.length === 0) {
      setBulkEditMode(false);
      return;
    }
    const ok = await onBulkUpdateSeats(changedBulkUpdates);
    if (ok) {
      setBulkEditMode(false);
      setBulkDrafts({});
    }
  }

  const parsedRows = clampInt(rowsInput, 1, 30, 10);
  const parsedCols = clampInt(colsInput, 1, 6, 4);
  const plannedCount = parsedRows * parsedCols;

  const matrix = useMemo(() => {
    if (seats.length === 0) return null;

    const coords = seats.map((s) => ({ seat: s, ...parseSeatCoords(s) }));
    const minRow = Math.min(...coords.map((c) => c.row));
    const maxRow = Math.max(...coords.map((c) => c.row));
    const minCol = Math.min(...coords.map((c) => c.col));
    const maxCol = Math.max(...coords.map((c) => c.col));

    const startRow = minRow === 0 ? 0 : 1;
    const startCol = minCol === 0 ? 0 : 1;

    const rowKeys: number[] = [];
    for (let r = startRow; r <= maxRow; r++) rowKeys.push(r);

    const colKeys: number[] = [];
    for (let c = startCol; c <= maxCol; c++) colKeys.push(c);

    const map = new Map<string, ApiVehicleSeat>();
    for (const item of coords) {
      map.set(`${item.row}:${item.col}`, item.seat);
    }

    return { rowKeys, colKeys, startRow, startCol, map };
  }, [seats]);

  const isPreviewMode = !loading && seats.length === 0;
  const displayColsCount = matrix ? matrix.colKeys.length : parsedCols;

  const aisleAfterColIndex = useMemo(() => {
    if (displayColsCount <= 1) return -1;
    if (displayColsCount === 3) {
      return threeColSplit === "1+2" ? 0 : 1;
    }
    return Math.floor(displayColsCount / 2) - 1;
  }, [displayColsCount, threeColSplit]);

  const gridTemplateColumns = useMemo(() => {
    const parts: string[] = ["24px"]; // row index gutter
    for (let i = 0; i < displayColsCount; i++) {
      parts.push("minmax(0, 1fr)");
      if (i === aisleAfterColIndex) {
        parts.push("20px"); // aisle gap
      }
    }
    return parts.join(" ");
  }, [displayColsCount, aisleAfterColIndex]);

  const capacity = vehicle?.seat_capacity ?? 0;
  const configuredCount = seats.length;
  const capacityDiff = configuredCount - capacity;
  const capacityPct =
    capacity > 0 ? Math.min(100, Math.round((configuredCount / capacity) * 100)) : 0;

  return (
    <ModalShell
      open={Boolean(vehicle)}
      onClose={onClose}
      title={vehicle ? `ប្លង់កៅអី · ${vehicle.license_plate}` : ""}
      subtitle={
        vehicle
          ? `${vehicleTypeName ?? `Type #${vehicle.vehicle_type_id}`} · ${vehicle.vehicle_class.toUpperCase()} · ចំណុះ ${vehicle.seat_capacity} កៅអី`
          : undefined
      }
      error={error}
      maxWidth="2xl"
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Column: Capacity Summary + Generator Form + Legend */}
        <div className="space-y-4 lg:col-span-5">
          {/* Capacity Status Card */}
          <div className="rounded-2xl border border-line bg-surface/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted">
                កៅអីក្នុងប្លង់បច្ចុប្បន្ន
              </span>
              {configuredCount === 0 ? (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                  មិនទាន់មានកៅអី
                </span>
              ) : capacityDiff === 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  គ្រប់ចំណុះ
                </span>
              ) : capacityDiff < 0 ? (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                  ខ្វះ {Math.abs(capacityDiff)} កៅអី
                </span>
              ) : (
                <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                  លើស {capacityDiff} កៅអី
                </span>
              )}
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-ink tabular-nums">
                {configuredCount}
              </span>
              <span className="text-xs text-muted tabular-nums">
                / {capacity} កៅអីសរុប
              </span>
            </div>

            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  capacityDiff === 0 && configuredCount > 0
                    ? "bg-emerald-500"
                    : capacityDiff > 0
                      ? "bg-accent"
                      : "bg-blue-500"
                )}
                style={{ width: `${capacityPct}%` }}
              />
            </div>
          </div>

          {/* Auto-Generator Card */}
          <form
            onSubmit={onGenerate}
            className="space-y-4 rounded-2xl border border-line bg-white p-4 shadow-xs"
          >
            <div>
              <h3 className="text-xs font-bold text-ink">
                បង្កើតប្លង់កៅអីស្វ័យប្រវត្តិ
              </h3>
              <p className="mt-0.5 text-[11px] text-muted">
                ជ្រើសគំរូរហ័ស ឬកំណត់ចំនួនជួរដេក និងជួរឈរដោយផ្ទាល់
              </p>
            </div>

            {/* Quick Presets */}
            <div>
              <span className="mb-1.5 block text-[11px] font-semibold text-muted">
                គំរូពេញនិយម
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {SEAT_PRESETS.map((preset) => {
                  const active =
                    parsedRows === preset.rows && parsedCols === preset.cols;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onRowsChange(String(preset.rows));
                        onColsChange(String(preset.cols));
                      }}
                      className={cn(
                        "flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs transition",
                        active
                          ? "border-accent bg-accent/10 font-semibold text-accent"
                          : "border-line bg-surface/50 text-ink hover:border-accent/40 hover:bg-surface"
                      )}
                    >
                      <span className="truncate">{preset.label}</span>
                      <span className="ml-1 shrink-0 text-[10px] opacity-75 tabular-nums">
                        {preset.rows}×{preset.cols}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rows & Columns Steppers */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-muted">
                  ជួរដេក (Rows)
                </label>
                <div className="flex items-center rounded-xl border border-line bg-surface/40 p-1">
                  <button
                    type="button"
                    onClick={() =>
                      onRowsChange(String(Math.max(1, parsedRows - 1)))
                    }
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-white hover:text-ink"
                    aria-label="Decrease rows"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={rowsInput}
                    onChange={(e) => onRowsChange(e.target.value)}
                    className="w-full bg-transparent text-center text-sm font-bold text-ink outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onRowsChange(String(Math.min(30, parsedRows + 1)))
                    }
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-white hover:text-ink"
                    aria-label="Increase rows"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-muted">
                  ជួរឈរ (Cols)
                </label>
                <div className="flex items-center rounded-xl border border-line bg-surface/40 p-1">
                  <button
                    type="button"
                    onClick={() =>
                      onColsChange(String(Math.max(1, parsedCols - 1)))
                    }
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-white hover:text-ink"
                    aria-label="Decrease columns"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    required
                    value={colsInput}
                    onChange={(e) => onColsChange(e.target.value)}
                    className="w-full bg-transparent text-center text-sm font-bold text-ink outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onColsChange(String(Math.min(6, parsedCols + 1)))
                    }
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-white hover:text-ink"
                    aria-label="Increase columns"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {configuredCount > 0 && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-500/30">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  ការបង្កើតប្លង់ថ្មីនឹងកំណត់កៅអីទាំង {configuredCount} ឡើងវិញ។
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={cn(ui.primaryBtn, "w-full")}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              បង្កើតប្លង់កៅអី ({plannedCount} កៅអី)
            </button>
          </form>

          {/* Legend */}
          <div className="rounded-2xl border border-line bg-surface/40 px-4 py-3">
            <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-[11px] text-muted">
              <div className="flex items-center gap-2">
                <Pencil className="h-3.5 w-3.5 text-accent" />
                <span>ចុចកៅអី ដើម្បីកែប្រែ</span>
              </div>
              <div className="flex items-center gap-2">
                <Plus className="h-3.5 w-3.5 text-emerald-600" />
                <span>ចុច — ដើម្បីបន្ថែមកៅអី</span>
              </div>
              <div className="flex items-center gap-2">
                <SteeringWheelIcon className="h-3.5 w-3.5 text-ink" />
                <span>ផ្នែកអ្នកបើកបរ</span>
              </div>
              <div className="flex items-center gap-2">
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                <span>ចុច × ដើម្បីលុបកៅអី</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Bus Cabin Blueprint */}
        <div className="flex flex-col lg:col-span-7">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Armchair className="h-4 w-4 text-accent" />
              <span className="text-xs font-bold text-ink">
                {isPreviewMode
                  ? `គំរូមើលជាមុន (${parsedRows} ជួរ × ${parsedCols} ជួរឈរ)`
                  : `ប្លង់ក្នុងរថយន្ត (${matrix?.rowKeys.length ?? 0} ជួរ × ${displayColsCount} ជួរឈរ)`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!loading && seats.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (bulkEditMode) {
                      setBulkEditMode(false);
                      setBulkDrafts({});
                    } else {
                      enterBulkEdit();
                    }
                  }}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition",
                    bulkEditMode
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-line bg-white text-ink hover:border-accent/40 hover:bg-surface"
                  )}
                >
                  <Pencil className="h-3 w-3" />
                  {bulkEditMode ? "បិទកែប្រែទាំងអស់" : "កែប្រែទាំងអស់"}
                </button>
              )}

              {displayColsCount === 3 && (
                <div className="inline-flex items-center rounded-lg border border-line bg-surface p-0.5 text-[10px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setThreeColSplit("1+2")}
                    className={cn(
                      "rounded-md px-2 py-0.5 transition",
                      threeColSplit === "1+2"
                        ? "bg-white text-ink shadow-2xs"
                        : "text-muted hover:text-ink"
                    )}
                  >
                    1 + 2
                  </button>
                  <button
                    type="button"
                    onClick={() => setThreeColSplit("2+1")}
                    className={cn(
                      "rounded-md px-2 py-0.5 transition",
                      threeColSplit === "2+1"
                        ? "bg-white text-ink shadow-2xs"
                        : "text-muted hover:text-ink"
                    )}
                  >
                    2 + 1
                  </button>
                </div>
              )}

              {isPreviewMode && (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
                  មិនទាន់រក្សាទុក
                </span>
              )}
            </div>
          </div>

          {seatEditor && !loading && (
            <form
              onSubmit={handleSeatEditorSubmit}
              className="mb-3 rounded-2xl border border-accent/30 bg-orange-50/50 p-3 dark:border-accent/40"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-ink">
                  {seatEditor.mode === "edit"
                    ? `កែប្រែកៅអី · ${seatEditor.seatNumber || "#"}`
                    : "បន្ថែមកៅអីថ្មី"}
                </span>
                <button
                  type="button"
                  onClick={() => setSeatEditor(null)}
                  className="rounded-md p-1 text-muted hover:bg-white hover:text-ink"
                  aria-label="Close seat editor"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-muted">
                    លេខកៅអី
                  </label>
                  <input
                    required
                    value={seatEditor.seatNumber}
                    onChange={(e) =>
                      setSeatEditor((prev) =>
                        prev ? { ...prev, seatNumber: e.target.value } : prev
                      )
                    }
                    placeholder="1A"
                    className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-bold text-ink outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-muted">
                    ជួរដេក (Row)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    required
                    value={seatEditor.row}
                    onChange={(e) =>
                      setSeatEditor((prev) =>
                        prev ? { ...prev, row: e.target.value } : prev
                      )
                    }
                    className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-accent tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-muted">
                    ជួរឈរ (Col)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    required
                    value={seatEditor.col}
                    onChange={(e) =>
                      setSeatEditor((prev) =>
                        prev ? { ...prev, col: e.target.value } : prev
                      )
                    }
                    className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-accent tabular-nums"
                  />
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-end gap-2">
                {seatEditor.mode === "edit" && seatEditor.seatId != null && (
                  <button
                    type="button"
                    disabled={savingSeat || deletingSeatId === seatEditor.seatId}
                    onClick={() => {
                      const id = seatEditor.seatId!;
                      setSeatEditor(null);
                      onDeleteSeat(id);
                    }}
                    className="mr-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    លុបកៅអី
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSeatEditor(null)}
                  className="rounded-lg border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-ink transition hover:bg-surface"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  disabled={savingSeat}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-accent-dark disabled:opacity-50"
                >
                  {savingSeat ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  រក្សាទុក
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 rounded-[26px] border-2 border-line bg-surface/50 py-20 text-xs text-muted">
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
              <span>កំពុងទាញយកប្លង់កៅអី...</span>
            </div>
          ) : (
            <div className="relative flex-1 rounded-[28px] border-2 border-line bg-surface/60 p-4 sm:p-5">
              {/* Bus Front Windshield */}
              <div className="mb-3 flex flex-col items-center">
                <div className="h-1.5 w-28 rounded-full bg-ink/20" />
                <span className="mt-1.5 text-[10px] font-bold tracking-widest text-muted uppercase">
                  ខាងមុខរថយន្ត · Front
                </span>
              </div>

              {/* Driver & Entrance Door Header */}
              <div className="mb-3.5 flex items-center justify-between border-b border-dashed border-line pb-3">
                <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-1.5 shadow-2xs">
                  <SteeringWheelIcon className="h-4 w-4 text-ink" />
                  <span className="text-[11px] font-semibold text-ink">
                    អ្នកបើកបរ
                  </span>
                </div>

                <div className="flex items-center gap-1.5 rounded-xl border border-dashed border-line px-3 py-1.5 text-[11px] font-medium text-muted">
                  <DoorOpen className="h-3.5 w-3.5" />
                  <span>ទ្វារចូល</span>
                </div>
              </div>

              {/* Column Letter Headers */}
              <div
                className="mb-2 grid items-center gap-1.5 px-1"
                style={{ gridTemplateColumns }}
              >
                <span />
                {Array.from({ length: displayColsCount }).map((_, idx) => {
                  const colNum = matrix ? matrix.colKeys[idx] : idx + 1;
                  const letter = colIndexToLetter(
                    matrix && matrix.startCol === 0 ? colNum + 1 : colNum
                  );
                  return (
                    <div key={`hdr-${idx}`} className="contents">
                      <span className="text-center text-[10px] font-bold tracking-wider text-muted">
                        {letter}
                      </span>
                      {idx === aisleAfterColIndex && (
                        <span className="text-center text-[9px] font-medium text-muted/60">
                          |
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Seat Rows */}
              <div className="max-h-[340px] space-y-2 overflow-y-auto px-1 py-0.5">
                {(matrix
                  ? matrix.rowKeys
                  : Array.from({ length: parsedRows }, (_, i) => i + 1)
                ).map((rowNum) => {
                  const displayRowLabel =
                    matrix && matrix.startRow === 0 ? rowNum + 1 : rowNum;
                  const colList = matrix
                    ? matrix.colKeys
                    : Array.from({ length: parsedCols }, (_, i) => i + 1);

                  return (
                    <div
                      key={`row-${rowNum}`}
                      className="grid items-center gap-1.5"
                      style={{ gridTemplateColumns }}
                    >
                      <span className="text-center text-[11px] font-semibold text-muted tabular-nums">
                        {displayRowLabel}
                      </span>

                      {colList.map((colNum, colIdx) => {
                        const seat = matrix?.map.get(`${rowNum}:${colNum}`);
                        const previewLabel = `${displayRowLabel}${colIndexToLetter(
                          matrix && matrix.startCol === 0 ? colNum + 1 : colNum
                        )}`;
                        const isDeleting =
                          seat != null && deletingSeatId === seat.seat_id;
                        const isSelected =
                          seat != null &&
                          seatEditor?.mode === "edit" &&
                          seatEditor.seatId === seat.seat_id;
                        const bulkValue =
                          seat != null
                            ? (bulkDrafts[seat.seat_id] ?? seat.seat_number)
                            : "";
                        const isBulkModified =
                          seat != null &&
                          bulkEditMode &&
                          bulkValue.trim() !== "" &&
                          bulkValue.trim() !== seat.seat_number;

                        return (
                          <div key={`cell-${rowNum}-${colNum}`} className="contents">
                            {isPreviewMode ? (
                              <div className="flex h-11 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-white/50 text-[11px] font-semibold text-muted dark:bg-slate-800/40">
                                <span className="mb-1 h-1 w-5 rounded-full bg-line" />
                                <span className="tabular-nums">{previewLabel}</span>
                              </div>
                            ) : seat ? (
                              bulkEditMode ? (
                                <div
                                  className={cn(
                                    "flex h-12 flex-col items-center justify-center rounded-xl border px-1.5 transition",
                                    isBulkModified
                                      ? "border-accent bg-orange-50/60 ring-2 ring-accent/20"
                                      : "border-line bg-white"
                                  )}
                                >
                                  <span className="mb-1 h-1 w-5 rounded-full bg-ink/15" />
                                  <input
                                    type="text"
                                    value={bulkValue}
                                    onChange={(e) =>
                                      setBulkDrafts((prev) => ({
                                        ...prev,
                                        [seat.seat_id]: e.target.value,
                                      }))
                                    }
                                    aria-label={`Seat ${seat.seat_number} number`}
                                    className="w-full rounded bg-transparent text-center text-xs font-bold text-ink outline-none tabular-nums"
                                  />
                                </div>
                              ) : (
                                <div
                                  className={cn(
                                    "group relative flex h-12 flex-col items-center justify-center rounded-xl border bg-white shadow-2xs transition",
                                    isSelected
                                      ? "border-accent ring-2 ring-accent/25"
                                      : "border-line hover:border-accent/50 hover:shadow-sm"
                                  )}
                                >
                                  <button
                                    type="button"
                                    onClick={() => openEditSeat(seat)}
                                    title={`កែប្រែកៅអី ${seat.seat_number}`}
                                    className="flex h-full w-full flex-col items-center justify-center rounded-xl px-1.5"
                                  >
                                    <span
                                      className={cn(
                                        "mb-1 h-1 w-6 rounded-full transition-colors",
                                        isSelected
                                          ? "bg-accent"
                                          : "bg-ink/15 group-hover:bg-accent/60"
                                      )}
                                    />
                                    <span className="text-xs font-bold text-ink tabular-nums">
                                      {seat.seat_number}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => onDeleteSeat(seat.seat_id)}
                                    title={`លុបកៅអី ${seat.seat_number}`}
                                    aria-label={`លុបកៅអី ${seat.seat_number}`}
                                    className={cn(
                                      "absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-md text-muted transition",
                                      isDeleting
                                        ? "opacity-100"
                                        : "opacity-60 hover:bg-red-50 hover:text-red-600 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                                    )}
                                  >
                                    {isDeleting ? (
                                      <Loader2 className="h-3 w-3 animate-spin text-accent" />
                                    ) : (
                                      <X className="h-3 w-3" />
                                    )}
                                  </button>
                                </div>
                              )
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  openCreateSeat(rowNum, colNum, previewLabel)
                                }
                                title={`បន្ថែមកៅអីនៅទីតាំង ${previewLabel}`}
                                className="flex h-12 items-center justify-center rounded-xl border border-dashed border-line/70 text-[10px] font-medium text-muted/50 transition hover:border-accent/50 hover:bg-white/60 hover:text-accent"
                              >
                                +
                              </button>
                            )}

                            {colIdx === aisleAfterColIndex && (
                              <div
                                aria-hidden="true"
                                className="flex h-full items-center justify-center"
                              >
                                <span className="h-6 w-px border-l border-dashed border-line/80" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {bulkEditMode && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-white px-3 py-2">
                  <span className="text-xs text-muted">
                    បានកែប្រែ{" "}
                    <span className="font-bold text-ink tabular-nums">
                      {changedBulkUpdates.length}
                    </span>{" "}
                    កៅអី
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBulkEditMode(false);
                        setBulkDrafts({});
                      }}
                      className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface"
                    >
                      បោះបង់
                    </button>
                    <button
                      type="button"
                      disabled={savingSeat || changedBulkUpdates.length === 0}
                      onClick={handleBulkSave}
                      className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1 text-xs font-bold text-white transition hover:bg-accent-dark disabled:opacity-50"
                    >
                      {savingSeat ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      រក្សាទុកទាំងអស់ ({changedBulkUpdates.length})
                    </button>
                  </div>
                </div>
              )}

              {/* Bus Rear Footer */}
              <div className="mt-3 flex items-center justify-center border-t border-dashed border-line pt-2.5">
                <span className="text-[10px] font-semibold tracking-widest text-muted/70 uppercase">
                  ផ្នែកខាងក្រោយ · Rear
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}
