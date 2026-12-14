"use client";

import { useState } from "react";
import {
  Briefcase,
  Calendar,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  Save,
  Shield,
  UserRound,
} from "lucide-react";
import ModalShell from "@/components/ui/ModalShell";
import { ui } from "@/components/ui/uiClasses";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ApiStaffView } from "@/types/api";

type StaffRole = "DRIVER" | "STAFF" | "ADMIN";

interface StaffFormModalProps {
  open: boolean;
  editingStaff: ApiStaffView | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role: StaffRole;
  birthday: string;
  licenseNumber: string;
  licenseExpiry: string;
  submitting: boolean;
  error: string;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRoleChange: (value: StaffRole) => void;
  onBirthdayChange: (value: string) => void;
  onLicenseNumberChange: (value: string) => void;
  onLicenseExpiryChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

const ROLE_LABEL: Record<StaffRole, string> = {
  DRIVER: "អ្នកបើកបរ (DRIVER)",
  STAFF: "បុគ្គលិក (STAFF)",
  ADMIN: "អ្នកគ្រប់គ្រង (ADMIN)",
};

export default function StaffFormModal({
  open,
  editingStaff,
  firstName,
  lastName,
  email,
  phone,
  password,
  role,
  birthday,
  licenseNumber,
  licenseExpiry,
  submitting,
  error,
  onFirstNameChange,
  onLastNameChange,
  onEmailChange,
  onPhoneChange,
  onPasswordChange,
  onRoleChange,
  onBirthdayChange,
  onLicenseNumberChange,
  onLicenseExpiryChange,
  onSubmit,
  onClose,
}: StaffFormModalProps) {
  const [showPassword, setShowPassword] = useState(false);

  const fullName = `${firstName} ${lastName}`.trim();
  const initials = getInitials(firstName, lastName, "ST");

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingStaff ? "កែប្រែព័ត៌មានបុគ្គលិក" : "បន្ថែមបុគ្គលិកថ្មី"}
      subtitle={
        editingStaff
          ? `${editingStaff.first_name} ${editingStaff.last_name} · ${editingStaff.email}`
          : "បំពេញព័ត៌មានគណនីបុគ្គលិក ឬអ្នកបើកបរសម្រាប់ប្រព័ន្ធ"
      }
      error={error}
      maxWidth="lg"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {/* Section 1: Personal & Account Info */}
        <div className="space-y-3.5 rounded-2xl border border-line bg-surface/50 p-4">
          {/* Role Segmented Control */}
          <div>
            <label className={ui.label}>តួនាទីក្នុងប្រព័ន្ធ</label>
            <div
              className={cn(
                "grid gap-2 rounded-xl border border-line bg-white p-1",
                editingStaff ? "grid-cols-3" : "grid-cols-2"
              )}
            >
              <button
                type="button"
                onClick={() => onRoleChange("DRIVER")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                  role === "DRIVER"
                    ? "bg-accent text-white shadow-2xs"
                    : "text-muted hover:bg-surface hover:text-ink"
                )}
              >
                <UserRound className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">អ្នកបើកបរ</span>
              </button>
              <button
                type="button"
                onClick={() => onRoleChange("STAFF")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                  role === "STAFF"
                    ? "bg-ink text-white shadow-2xs"
                    : "text-muted hover:bg-surface hover:text-ink"
                )}
              >
                <Briefcase className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">បុគ្គលិក</span>
              </button>
              {editingStaff && (
                <button
                  type="button"
                  onClick={() => onRoleChange("ADMIN")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                    role === "ADMIN"
                      ? "bg-ink text-white shadow-2xs"
                      : "text-muted hover:bg-surface hover:text-ink"
                  )}
                >
                  <Shield className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">ADMIN</span>
                </button>
              )}
            </div>
          </div>

          {/* First & Last Name */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={ui.label}>នាមខ្លួន *</label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  required
                  value={firstName}
                  onChange={(e) => onFirstNameChange(e.target.value)}
                  placeholder="ឧ. Sok"
                  className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3.5 text-sm font-medium text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                />
              </div>
            </div>
            <div>
              <label className={ui.label}>នាមត្រកូល *</label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  required
                  value={lastName}
                  onChange={(e) => onLastNameChange(e.target.value)}
                  placeholder="ឧ. Dara"
                  className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3.5 text-sm font-medium text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                />
              </div>
            </div>
          </div>

          {/* Email & Phone */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={ui.label}>អ៊ីម៉ែល *</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => onEmailChange(e.target.value)}
                  placeholder="driver@example.com"
                  className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3.5 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                />
              </div>
            </div>
            <div>
              <label className={ui.label}>លេខទូរស័ព្ទ</label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  value={phone}
                  onChange={(e) => onPhoneChange(e.target.value)}
                  placeholder="012334343"
                  className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3.5 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15 tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Birthday & Password (Create mode only) */}
          <div className={cn("grid gap-3", !editingStaff && "sm:grid-cols-2")}>
            <div>
              <label className={ui.label}>ថ្ងៃកំណើត</label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => onBirthdayChange(e.target.value)}
                  className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3.5 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                />
              </div>
            </div>

            {!editingStaff && (
              <div>
                <label className={ui.label}>លេខសម្ងាត់ *</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => onPasswordChange(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-10 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted transition hover:bg-surface hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 2: Driver License Details */}
        <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
              <CreditCard className="h-3.5 w-3.5 text-accent" />
              ព័ត៌មានប័ណ្ណបើកបរ
            </span>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                role === "DRIVER"
                  ? "bg-orange-50 text-accent"
                  : "bg-surface text-muted"
              )}
            >
              {role === "DRIVER" ? "សម្រាប់អ្នកបើកបរ" : "ស្រេចចិត្ត"}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={ui.label}>លេខប័ណ្ណបើកបរ</label>
              <div className="relative">
                <CreditCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  value={licenseNumber}
                  onChange={(e) => onLicenseNumberChange(e.target.value)}
                  placeholder="DL-123456"
                  className="w-full rounded-xl border border-line bg-surface/40 py-2.5 pl-9 pr-3.5 font-mono text-sm text-ink outline-none transition focus:border-accent focus:bg-white focus:ring-2 focus:ring-accent/15"
                />
              </div>
            </div>
            <div>
              <label className={ui.label}>ថ្ងៃផុតកំណត់</label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="date"
                  value={licenseExpiry}
                  onChange={(e) => onLicenseExpiryChange(e.target.value)}
                  className="w-full rounded-xl border border-line bg-surface/40 py-2.5 pl-9 pr-3.5 text-sm text-ink outline-none transition focus:border-accent focus:bg-white focus:ring-2 focus:ring-accent/15"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Live Preview + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-ink">
                {fullName || "បុគ្គលិកថ្មី"}
              </p>
              <p className="text-[11px] text-muted">{ROLE_LABEL[role]}</p>
            </div>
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
