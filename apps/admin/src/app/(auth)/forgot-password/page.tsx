
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setBusy(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to process your request."
        );
      }

      setSuccess(
        result.message ||
          "If your account exists, password reset instructions will be sent to your registered email address."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the server. Please try again."
      );
    } finally {
      setBusy(false);
    }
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

      {/* Forgot Password Card */}
      <div className="change-password-card relative z-10 my-0 mx-auto w-full max-w-[480px] shrink-0 overflow-visible rounded-[28px] border border-white/15 bg-gradient-to-br from-[#fffdf7] via-[#f8f7f1] to-[#e9edf2] shadow-[0_30px_100px_rgba(0,0,0,0.35)]">

        {/* Fortuna accent */}
        <div className="h-1.5 w-full rounded-t-[28px] bg-gradient-to-r from-[#C8102E] via-[#005F99] to-[#C8102E]" />

        <div className="p-6 sm:p-10">

          {/* Back to Login */}
          <Link
            href="/login"
            className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-[#005F99]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sign in
          </Link>

          {/* Icon */}
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#005F99]/10 bg-gradient-to-br from-white to-[#e8f1f8] shadow-sm">
            <KeyRound className="h-7 w-7 text-[#005F99]" />
          </div>

          {/* Heading */}
          <div className="mb-7">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#C8102E]">
              Account Recovery
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-[#0B1E33] sm:text-3xl">
              Forgot Password?
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Forgot your password? Enter your registered business
              email address below. We will send you instructions
              to securely reset your password.
            </p>
          </div>

          {/* Recovery Form */}
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Business Email */}
            <div className="space-y-2">
              <label
                htmlFor="recovery-email"
                className="block text-sm font-medium text-slate-700"
              >
                Registered Business Email
              </label>

              <div className="relative">
                <Mail className="absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />

                <input
                  id="recovery-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white/80 py-3.5 pl-12 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-[#005F99] focus:ring-4 focus:ring-[#005F99]/10"
                />
              </div>

              <p className="text-xs leading-5 text-slate-400">
                Use the email address assigned to you in Connect Hub User Master.
              </p>
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Success */}
            {success && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm leading-5 text-emerald-700"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={busy}
              className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#005F99] to-[#0B1E33] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#005F99]/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />

              <span>
                {busy ? "Sending Request..." : "Send Reset Instructions"}
              </span>

              {!busy && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {/* Information */}
          <div className="mt-7 flex items-start gap-3 border-t border-slate-200 pt-5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#005F99]" />

            <p className="text-xs leading-5 text-slate-500">
              Your old password is not required. For security,
              reset instructions are provided only through the
              registered account recovery process.
            </p>
          </div>

          {/* Footer */}
          <div className="mt-7 border-t border-slate-200 pt-5 text-center">
            <p className="text-xs text-slate-500">
              Fortuna Connect Hub
            </p>

            <p className="mt-1 text-[10px] tracking-wide text-slate-400">
              SECURE ACCESS · ACCOUNT RECOVERY
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
