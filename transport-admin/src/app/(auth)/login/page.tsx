"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Bus,
  Lock,
  Mail,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ArrowRight,
  Route,
  Ticket,
  ShieldCheck,
  KeyRound,
  CheckCircle,
  X,
  Sun,
  Moon,
} from "lucide-react";

import { forgotPassword, login, resetPassword, verifyResetOtp } from "@/services/auth";
import { getAccessToken, getApiErrorMessage } from "@/services/api";
import { useTheme } from "@/components/ui/ThemeProvider";
import { useToast } from "@/components/ui/ToastProvider";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white text-base text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#EA580C] focus:ring-4 focus:ring-[#EA580C]/10";

const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-6 text-base font-semibold text-white transition hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-60";

const ghostBtn =
  "rounded-xl border border-slate-200 px-5 py-3 text-base font-semibold text-slate-600 transition hover:bg-slate-50";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Forgot / Reset password modal
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetStep, setResetStep] = useState<1 | 2 | 3>(1);
  const [resetEmail, setResetEmail] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");

  useEffect(() => {
    if (getAccessToken()) router.replace("/dashboard");
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      await login({ email: email.trim(), password, user_type: "staff" });
      toast.success("ចូលប្រព័ន្ធដោយជោគជ័យ");
      router.replace("/dashboard");
    } catch (err) {
      const msg = getApiErrorMessage(err, "អ៊ីម៉ែល ឬលេខសម្ងាត់មិនត្រឹមត្រូវ");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  function openResetModal() {
    setResetStep(1);
    setResetEmail(email.trim());
    setResetOtp("");
    setResetToken("");
    setNewPassword("");
    setConfirmNewPassword("");
    setResetError("");
    setShowResetModal(true);
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    setResetLoading(true);
    try {
      await forgotPassword({ email: resetEmail.trim(), user_type: "staff" });
      toast.success("បានផ្ញើលេខកូដ OTP ទៅកាន់អ៊ីម៉ែល");
      setResetStep(2);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setResetError(msg);
      toast.error(msg);
    } finally {
      setResetLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    setResetLoading(true);
    try {
      const res = await verifyResetOtp({
        email: resetEmail.trim(),
        otp: resetOtp.trim(),
        user_type: "staff",
      });
      setResetToken(res.reset_token);
      toast.success("ផ្ទៀងផ្ទាត់ OTP ដោយជោគជ័យ");
      setResetStep(3);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setResetError(msg);
      toast.error(msg);
    } finally {
      setResetLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    if (newPassword !== confirmNewPassword) {
      const msg = "លេខសម្ងាត់ថ្មី និងការបញ្ជាក់មិនត្រូវគ្នា";
      setResetError(msg);
      toast.warning(msg);
      return;
    }
    setResetLoading(true);
    try {
      await resetPassword({ reset_token: resetToken, new_password: newPassword });
      setShowResetModal(false);
      setEmail(resetEmail.trim());
      setPassword("");
      const msg = "ប្តូរលេខសម្ងាត់បានជោគជ័យ! សូមចូលប្រព័ន្ធដោយប្រើលេខសម្ងាត់ថ្មី។";
      setSuccessMsg(msg);
      toast.success("ប្តូរលេខសម្ងាត់បានជោគជ័យ");
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setResetError(msg);
      toast.error(msg);
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0F1F3D] px-4 py-10">
      {/* Background decoration */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-[#EA580C]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -right-40 h-[520px] w-[520px] rounded-full bg-[#2F6FD6]/20 blur-3xl" />

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        className="absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
      >
        {theme === "dark" ? <Sun size={18} className="text-amber-300" /> : <Moon size={18} />}
      </button>

      <div className="relative z-10 w-full max-w-[540px]">
        {/* Logo above card */}
        <div className="mb-8 flex flex-col items-center text-center">
          <img
            src="/logo.jpg"
            alt="CamRide logo"
            className="mb-4 h-16 w-16 rounded-2xl object-cover shadow-lg shadow-black/30 ring-2 ring-white/15"
          />
          <h1 className="text-3xl font-extrabold text-white">CamRide</h1>
          <p className="mt-1 text-base text-slate-300">ប្រព័ន្ធគ្រប់គ្រងការធ្វើដំណើរ</p>
        </div>

        {/* Login card */}
        <div className="rounded-3xl bg-white p-8 shadow-2xl sm:p-10">
          <div className="mb-8">
            <h2 className="text-3xl font-bold leading-[1.6] text-[#0F1F3D] dark:text-white">
            សូមស្វាគមន៍មកកាន់ CamRide
            </h2>
            <p className="mt-1 text-base leading-7 text-slate-500">
            សូមចូលគណនីរបស់អ្នក ដើម្បីបន្តប្រើប្រាស់ប្រព័ន្ធ
            </p>
          </div>

          {successMsg && (
            <div
              role="status"
              className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-base text-emerald-700"
            >
              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-base text-red-700"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email */}
            <div>
              <label htmlFor="email" className="mb-2 block text-base font-semibold text-slate-700">
                អ៊ីម៉ែល
              </label>
              <div className="group relative">
                <Mail
                  size={22}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-[#EA580C]"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@camride.com"
                  className={`${inputClass} h-14 pl-12 pr-4`}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="password" className="text-base font-semibold text-slate-700">
                  លេខសម្ងាត់
                </label>
                <button
                  type="button"
                  onClick={openResetModal}
                  className="text-sm font-semibold text-[#EA580C] hover:underline"
                >
                  ភ្លេចលេខសម្ងាត់?
                </button>
              </div>
              <div className="group relative">
                <Lock
                  size={22}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-[#EA580C]"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="បញ្ចូលលេខសម្ងាត់"
                  className={`${inputClass} h-14 pl-12 pr-14`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "លាក់លេខសម្ងាត់" : "បង្ហាញលេខសម្ងាត់"}
                  aria-pressed={showPassword}
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-[#0F1F3D] dark:hover:text-white"
                >
                  {showPassword ? <EyeOff size={22} /> : <Eye size={22} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className={`${primaryBtn} group h-14 w-full text-lg shadow-lg shadow-[#EA580C]/25`}
            >
              {loading ? (
                <>
                  <Loader2 size={22} className="animate-spin" />
                  កំពុងចូល...
                </>
              ) : (
                <>
                  ចូលប្រព័ន្ធ
                  <ArrowRight
                    size={22}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          {/* Security note */}
          <div className="mt-8 flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3.5">
            <ShieldCheck size={22} className="shrink-0 text-[#0F1F3D] dark:text-sky-300" />
            <p className="text-sm leading-6 text-slate-500">
              សម្រាប់តែបុគ្គលិក CamRide ដែលមានសិទ្ធិប៉ុណ្ណោះ
            </p>
          </div>
        </div>

        {/* Feature chips */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-300">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">
            <Route size={16} className="text-[#FB923C]" /> ផ្លូវ
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">
            <Bus size={16} className="text-[#FB923C]" /> យានជំនិះ
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">
            <Ticket size={16} className="text-[#FB923C]" /> ការកក់សំបុត្រ
          </span>
        </div>

        <p className="mt-6 text-center text-sm text-slate-400">© 2026 CamRide · Admin Portal</p>
      </div>

      {/* ============ RESET PASSWORD MODAL ============ */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-7 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C]">
                  <KeyRound size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#0F1F3D] dark:text-white">
                    {resetStep === 1
                      ? "កំណត់លេខសម្ងាត់ឡើងវិញ"
                      : resetStep === 2
                        ? "ផ្ទៀងផ្ទាត់កូដ OTP"
                        : "កំណត់លេខសម្ងាត់ថ្មី"}
                  </h3>
                  <p className="text-sm text-slate-500">ជំហាន {resetStep} / 3</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                aria-label="បិទ"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-6 flex gap-1.5">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 flex-1 rounded-full ${s <= resetStep ? "bg-[#EA580C]" : "bg-slate-200"}`}
                />
              ))}
            </div>

            {resetError && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{resetError}</span>
              </div>
            )}

            {resetStep === 1 && (
              <form onSubmit={handleSendOtp} className="space-y-5">
                <p className="text-base leading-7 text-slate-500">
                  សូមបញ្ចូលអ៊ីម៉ែលបុគ្គលិករបស់អ្នក។ យើងនឹងផ្ញើកូដ OTP ចំនួន 6 ខ្ទង់ ដើម្បីផ្ទៀងផ្ទាត់គណនី។
                </p>
                <div>
                  <label className="mb-2 block text-base font-semibold text-slate-700">អ៊ីម៉ែល</label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="admin@camride.com"
                    className={`${inputClass} h-14 px-4`}
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowResetModal(false)} className={ghostBtn}>
                    បោះបង់
                  </button>
                  <button type="submit" disabled={resetLoading} className={`${primaryBtn} py-3`}>
                    {resetLoading && <Loader2 size={16} className="animate-spin" />}
                    ផ្ញើកូដ OTP
                  </button>
                </div>
              </form>
            )}

            {resetStep === 2 && (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <p className="text-base leading-7 text-slate-500">
                  សូមបញ្ចូលកូដ OTP 6 ខ្ទង់ ដែលបានផ្ញើទៅ{" "}
                  <span className="font-semibold text-slate-700">{resetEmail}</span>
                </p>
                <div>
                  <label className="mb-2 block text-base font-semibold text-slate-700">កូដ OTP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value)}
                    placeholder="123456"
                    className={`${inputClass} h-14 px-4 text-center font-mono text-xl tracking-[0.5em]`}
                  />
                </div>
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setResetStep(1)}
                    className="text-base font-semibold text-slate-500 hover:text-slate-800"
                  >
                    ← ត្រឡប់ក្រោយ
                  </button>
                  <button type="submit" disabled={resetLoading} className={`${primaryBtn} py-3`}>
                    {resetLoading && <Loader2 size={16} className="animate-spin" />}
                    ផ្ទៀងផ្ទាត់
                  </button>
                </div>
              </form>
            )}

            {resetStep === 3 && (
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div>
                  <label className="mb-2 block text-base font-semibold text-slate-700">
                    លេខសម្ងាត់ថ្មី
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="បញ្ចូលលេខសម្ងាត់ថ្មី"
                    className={`${inputClass} h-14 px-4`}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-base font-semibold text-slate-700">
                    បញ្ជាក់លេខសម្ងាត់ថ្មី
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="បញ្ចូលលេខសម្ងាត់ថ្មីម្តងទៀត"
                    className={`${inputClass} h-14 px-4`}
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowResetModal(false)} className={ghostBtn}>
                    បោះបង់
                  </button>
                  <button type="submit" disabled={resetLoading} className={`${primaryBtn} py-3`}>
                    {resetLoading && <Loader2 size={16} className="animate-spin" />}
                    ប្តូរលេខសម្ងាត់
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}