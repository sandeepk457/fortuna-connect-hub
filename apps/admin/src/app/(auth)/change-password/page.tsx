
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function ChangePasswordPage() {
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const passwordChecks = [
    {
      label: "At least 12 characters",
      valid: newPassword.length >= 12,
    },
    {
      label: "Uppercase and lowercase letters",
      valid: /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword),
    },
    {
      label: "At least one number",
      valid: /\d/.test(newPassword),
    },
    {
      label: "At least one special character",
      valid: /[^A-Za-z0-9]/.test(newPassword),
    },
  ];

  const strength = passwordChecks.filter((check) => check.valid).length;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (newPassword.length < 12) {
      setError("New password must be at least 12 characters.");
      return;
    }

    if (newPassword.length > 200) {
      setError("New password is too long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from your current password.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Unable to change password.");
        return;
      }

      setSuccess(
        result.message ||
          "Password changed successfully. Please sign in again."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      window.setTimeout(() => {
        router.replace("/login");
      }, 1800);
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function PasswordInput({
    label,
    value,
    onChange,
    visible,
    toggleVisible,
    placeholder,
  }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    visible: boolean;
    toggleVisible: () => void;
    placeholder: string;
  }) {
    return (
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-700">
          {label}
        </label>

        <div className="relative">
          <LockKeyhole className="absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />

          <input
            type={visible ? "text" : "password"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            autoComplete="new-password"
            required
            maxLength={200}
            className="w-full rounded-xl border border-slate-200 bg-white/80 py-3.5 pl-12 pr-12 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-[#005F99] focus:ring-4 focus:ring-[#005F99]/10"
          />

          <button
            type="button"
            onClick={toggleVisible}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            {visible ? (
              <EyeOff className="h-[18px] w-[18px]" />
            ) : (
              <Eye className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>
      </div>
  );
  }

  return (
    <main className="change-password-page relative isolate flex min-h-screen min-h-dvh w-full flex-col items-center justify-start bg-[#0B1E33] px-4 py-5 sm:py-8">
      {/* Background effects */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#005F99]/20 blur-[120px]" />

        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-[#C8102E]/15 blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.15) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      {/* Main card - natural height, never viewport constrained */}
      <div className="change-password-card relative z-10 my-0 mx-auto w-full max-w-[480px] shrink-0 overflow-visible rounded-[28px] border border-white/15 bg-gradient-to-br from-[#fffdf7] via-[#f8f7f1] to-[#e9edf2] shadow-[0_30px_100px_rgba(0,0,0,0.35)]">
        {/* Accent */}
        <div className="h-1.5 w-full rounded-t-[28px] bg-gradient-to-r from-[#C8102E] via-[#005F99] to-[#C8102E]" />

        <div className="p-6 sm:p-10">
          {/* Header */}
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-[#005F99]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#005F99]/10 bg-gradient-to-br from-white to-[#e8f1f8] shadow-sm">
            <KeyRound className="h-7 w-7 text-[#005F99]" />
          </div>

          <div className="mb-7">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#C8102E]">
              Account Security
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-[#0B1E33] sm:text-3xl">
              Change Password
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Protect your account with a strong, unique password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Current password */}
            <PasswordInput
              label="Current Password"
              value={currentPassword}
              onChange={setCurrentPassword}
              visible={showCurrent}
              toggleVisible={() => setShowCurrent(!showCurrent)}
              placeholder="Enter current password"
            />

            {/* New password */}
            <PasswordInput
              label="New Password"
              value={newPassword}
              onChange={setNewPassword}
              visible={showNew}
              toggleVisible={() => setShowNew(!showNew)}
              placeholder="Create a new password"
            />

            {/* Password strength */}
            {newPassword.length > 0 && (
              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white/50 p-4">
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1.5 flex-1 rounded-full transition-all ${
                        strength >= level
                          ? strength <= 1
                            ? "bg-[#C8102E]"
                            : strength <= 2
                              ? "bg-orange-400"
                              : strength === 3
                                ? "bg-[#005F99]"
                                : "bg-emerald-500"
                          : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>

                <div className="space-y-2">
                  {passwordChecks.map((check) => (
                    <div
                      key={check.label}
                      className="flex items-center gap-2 text-xs"
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 ${
                          check.valid
                            ? "text-emerald-600"
                            : "text-slate-300"
                        }`}
                      />

                      <span
                        className={
                          check.valid
                            ? "text-emerald-700"
                            : "text-slate-500"
                        }
                      >
                        {check.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Confirm password */}
            <PasswordInput
              label="Confirm New Password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              visible={showConfirm}
              toggleVisible={() => setShowConfirm(!showConfirm)}
              placeholder="Re-enter new password"
            />

            {/* Password match status */}
            {confirmPassword.length > 0 && (
              <p
                className={`text-xs ${
                  confirmPassword === newPassword
                    ? "text-emerald-600"
                    : "text-[#C8102E]"
                }`}
              >
                {confirmPassword === newPassword
                  ? "✓ Passwords match"
                  : "Passwords do not match"}
              </p>
            )}

            {/* Error message */}
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Success message */}
            {success && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={busy}
              className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#005F99] to-[#0B1E33] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#005F99]/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {busy ? "Updating Password..." : "Update Password"}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-7 border-t border-slate-200 pt-5 text-center">
            <p className="text-xs text-slate-500">
              Fortuna Connect Hub
            </p>

            <p className="mt-1 text-[10px] tracking-wide text-slate-400">
              SECURE ACCESS · ACCOUNT PROTECTION
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
