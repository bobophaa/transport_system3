"use client";

import { useMemo, useState } from "react";
import {
  Armchair,
  Bus,
  Check,
  Crown,
  Hash,
  Loader2,
  Minus,
  Plus,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import ModalShell from "@/components/ui/ModalShell";
import { ui } from "@/components/ui/uiClasses";
import { cn } from "@/lib/utils";
import type { ApiVehicle, ApiVehicleType, VehicleClass } from "@/types/api";

interface VehicleFormModalProps {
  open: boolean;
  editingVehicle: ApiVehicle | null;
  vehicleTypes: ApiVehicleType[];
  licensePlate: string;
  vehicleTypeId: string;
  vehicleClass: VehicleClass;
  seatCapacity: string;
  facilitiesText: string;
  submitting: boolean;
  error: string;
  onLicensePlateChange: (value: string) => void;
  onVehicleTypeIdChange: (value: string) => void;
  onVehicleClassChange: (value: VehicleClass) => void;
  onSeatCapacityChange: (value: string) => void;
  onFacilitiesTextChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

const COMMON_FACILITIES = [
  "ម៉ាស៊ីនត្រជាក់",
  "វ៉ាយហ្វាយ",
  "រន្ធសាកថ្ម USB",
  "ភួយ",
  "ទឹកសុទ្ធ",
  "បន្ទប់ទឹក",
  "ទូរទស្សន៍",
] as const;

function parseFacilities(text: string): string[] {
  return text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function VehicleFormModal({
  open,
  editingVehicle,
  vehicleTypes,
  licensePlate,
  vehicleTypeId,
  vehicleClass,
  seatCapacity,
  facilitiesText,
  submitting,
  error,
  onLicensePlateChange,
  onVehicleTypeIdChange,
  onVehicleClassChange,
  onSeatCapacityChange,
  onFacilitiesTextChange,
  onSubmit,
  onClose,
}: VehicleFormModalProps) {
  const [customFacility, setCustomFacility] = useState("");

  const facilities = useMemo(
    () => parseFacilities(facilitiesText),
    [facilitiesText]
  );

  const parsedSeats = Math.max(1, parseInt(seatCapacity || "1", 10) || 1);

  function setFacilitiesList(next: string[]) {
    const deduped: string[] = [];
    const seen = new Set<string>();
    for (const item of next) {
      const clean = item.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push(clean);
      }
    }
    onFacilitiesTextChange(deduped.join(", "));
  }

  function toggleFacility(name: string) {
    const exists = facilities.some(
      (f) => f.toLowerCase() === name.toLowerCase()
    );
    if (exists) {
      setFacilitiesList(
        facilities.filter((f) => f.toLowerCase() !== name.toLowerCase())
      );
    } else {
      setFacilitiesList([...facilities, name]);
    }
  }

  function addCustomFacility() {
    const items = parseFacilities(customFacility);
    if (items.length === 0) return;
    setFacilitiesList([...facilities, ...items]);
    setCustomFacility("");
  }

  const customTags = facilities.filter(
    (f) =>
      !COMMON_FACILITIES.some(
        (preset) => preset.toLowerCase() === f.toLowerCase()
      )
  );

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={
        editingVehicle
          ? "កែសម្រួលព័ត៌មានយានយន្ត"
          : "បន្ថែមយានយន្តថ្មី"
      }
      subtitle={
        editingVehicle
          ? `លេខកូដ BUS-${editingVehicle.vehicle_id} · ធ្វើបច្ចុប្បន្នភាពព័ត៌មានយានយន្ត`
          : "បំពេញព័ត៌មានយានយន្តសម្រាប់បញ្ជីដឹកជញ្ជូន"
      }
      error={error}
      maxWidth="lg"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {/* Identity & Configuration Block */}
        <div className="space-y-3.5 rounded-2xl border border-line bg-surface/50 p-4">
          <div className="grid gap-3 sm:grid-cols-12">
            {/* License Plate */}
            <div className="sm:col-span-7">
              <label className={ui.label}>លេខផ្លាកលេខ</label>
              <div className="relative">
                <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  required
                  value={licensePlate}
                  onChange={(e) => onLicensePlateChange(e.target.value)}
                  placeholder="ឧ. 2A-1234 ឬ sr-3333-555"
                  className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3.5 text-sm font-semibold text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                />
              </div>
            </div>

            {/* Seat Capacity */}
            <div className="sm:col-span-5">
              <label className={ui.label}>ចំនួនកៅអី</label>
              <div className="flex items-center rounded-xl border border-line bg-white p-1 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
                <button
                  type="button"
                  onClick={() =>
                    onSeatCapacityChange(String(Math.max(1, parsedSeats - 1)))
                  }
                  aria-label="Decrease seat capacity"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-ink"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <div className="flex min-w-0 flex-1 items-center justify-center gap-1">
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={seatCapacity}
                    onChange={(e) => onSeatCapacityChange(e.target.value)}
                    className="w-12 bg-transparent text-center text-sm font-bold text-ink outline-none tabular-nums"
                  />
                  <span className="text-[11px] font-medium text-muted">
                    កៅអី
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSeatCapacityChange(String(Math.min(100, parsedSeats + 1)))
                  }
                  aria-label="Increase seat capacity"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-ink"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {/* Vehicle Type */}
            <div>
              <label className={ui.label}>ប្រភេទយានយន្ត</label>
              <div className="relative">
                <Bus className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <select
                  value={vehicleTypeId}
                  onChange={(e) => onVehicleTypeIdChange(e.target.value)}
                  className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                >
                  {vehicleTypes.length === 0 ? (
                    <option value="1">Standard Bus</option>
                  ) : (
                    vehicleTypes.map((vt) => (
                      <option key={vt.vehicle_type_id} value={vt.vehicle_type_id}>
                        {vt.type_name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Service Class Segmented Toggle */}
            <div>
              <label className={ui.label}>ប្រភេទសេវាកម្ម</label>
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-white p-1">
                <button
                  type="button"
                  onClick={() => onVehicleClassChange("normal")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                    vehicleClass === "normal"
                      ? "bg-ink text-white shadow-2xs"
                      : "text-muted hover:bg-surface hover:text-ink"
                  )}
                >
                  <Armchair className="h-3.5 w-3.5" />
                  <span>ធម្មតា</span>
                </button>
                <button
                  type="button"
                  onClick={() => onVehicleClassChange("vip")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                    vehicleClass === "vip"
                      ? "bg-accent text-white shadow-2xs"
                      : "text-muted hover:bg-surface hover:text-ink"
                  )}
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>VIP</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Facilities Tag Picker */}
        <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-ink">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>បរិក្ខារបន្ថែម</span>
            </label>
            <span className="text-[11px] text-muted tabular-nums">
              បានជ្រើស {facilities.length} មុខ
            </span>
          </div>

          {/* Preset Facility Chips */}
          <div className="flex flex-wrap gap-1.5">
            {COMMON_FACILITIES.map((item) => {
              const active = facilities.some(
                (f) => f.toLowerCase() === item.toLowerCase()
              );
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleFacility(item)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition",
                    active
                      ? "border-accent bg-orange-50 font-semibold text-accent dark:border-accent/50"
                      : "border-line bg-surface/60 text-muted hover:border-accent/40 hover:text-ink"
                  )}
                >
                  {active ? (
                    <Check className="h-3 w-3 shrink-0" />
                  ) : (
                    <Plus className="h-3 w-3 shrink-0 opacity-70" />
                  )}
                  <span>{item}</span>
                </button>
              );
            })}
          </div>

          {/* Custom / Existing Extra Tags */}
          {customTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-dashed border-line pt-2.5">
              {customTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-accent"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => toggleFacility(tag)}
                    aria-label={`Remove ${tag}`}
                    className="rounded-full p-0.5 hover:bg-white/60"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Add Custom Facility Input */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customFacility}
              onChange={(e) => setCustomFacility(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addCustomFacility();
                }
              }}
              onBlur={addCustomFacility}
              placeholder="បន្ថែមបរិក្ខារផ្សេងទៀត (រួចចុច Enter)..."
              className="w-full rounded-xl border border-line bg-surface/40 px-3 py-2 text-xs text-ink outline-none transition focus:border-accent focus:bg-white focus:ring-2 focus:ring-accent/15"
            />
            <button
              type="button"
              onClick={addCustomFacility}
              disabled={!customFacility.trim()}
              className="shrink-0 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition hover:border-accent/40 hover:bg-white disabled:opacity-40"
            >
              បន្ថែម
            </button>
          </div>
        </div>

        {/* Footer Summary + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className="text-xs text-muted">
            <span className="font-semibold text-ink">
              {licensePlate.trim() || "—"}
            </span>{" "}
            · {parsedSeats} កៅអី ·{" "}
            <span
              className={cn(
                "font-semibold",
                vehicleClass === "vip" ? "text-accent" : "text-ink"
              )}
            >
              {vehicleClass === "vip" ? "VIP" : "ធម្មតា"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className={ui.secondaryBtn}
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={ui.primaryBtn}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              រក្សាទុក
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
