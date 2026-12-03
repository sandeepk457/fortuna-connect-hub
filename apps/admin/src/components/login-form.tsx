
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserPlus,
  X,
  CheckCircle2,
} from "lucide-react";

export default function LoginForm() {
  const router = useRouter();

  // Login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Registration modal state
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registerBusy, setRegisterBusy] = useState(false);
  const [registerError, setRegisterError] = useState("");
  const [registerSuccess, setRegisterSuccess] = useState("");

  // ================= LOGIN =================
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setError("");
    setBusy(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.error || "Sign-in failed. Check your details and try again."
        );
      }

      // Successful login: navigate to dashboard
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to sign in. Check your database setup."
      );
    } finally {
      setBusy(false);
    }
  }

  // ================= OPEN REGISTRATION =================
  function openRegistration() {
    setRegisterEmail(email);
    setRegisterPassword("");
    setConfirmPassword("");
    setRegisterError("");
    setRegisterSuccess("");
    setShowRegisterPassword(false);
    setShowConfirmPassword(false);
    setRegisterOpen(true);
  }

  // ================= CLEAR REGISTRATION =================
  function clearRegistration() {
    setRegisterEmail("");
    setRegisterPassword("");
    setConfirmPassword("");
    setRegisterError("");
    setRegisterSuccess("");
    setShowRegisterPassword(false);
    setShowConfirmPassword(false);
  }

  // ================= CLOSE MODAL =================
  function closeRegistration() {
    if (registerBusy) return;

    setRegisterOpen(false);
    clearRegistration();
  }

  // ================= REGISTER =================
  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (registerBusy) return;

    setRegisterError("");
    setRegisterSuccess("");

    if (registerPassword.length < 8) {
      setRegisterError("Password must contain at least 8 characters.");
      return;
    }

    if (registerPassword !== confirmPassword) {
      setRegisterError("Password and confirm password do not match.");
      return;
    }

    setRegisterBusy(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          email: registerEmail.trim().toLowerCase(),
          password: registerPassword,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.error || "Registration failed. Please try again."
        );
      }

      setRegisterSuccess(
        result.message ||
          "Password registered successfully. You can now sign in."
      );

      // Populate login form
      setEmail(registerEmail.trim().toLowerCase());
      setPassword("");

      // Clear registration password fields
      setRegisterPassword("");
      setConfirmPassword("");
      setShowRegisterPassword(false);
      setShowConfirmPassword(false);
    } catch (e) {
      setRegisterError(
        e instanceof Error
          ? e.message
          : "Unable to complete registration."
      );
    } finally {
      setRegisterBusy(false);
    }
  }

  return (
    <>
      {/* ================= LOGIN FORM ================= */}

      <form className="login-form" onSubmit={handleSubmit}>
        <div className="form-heading">
          <h2>Sign in to your workspace</h2>
        </div>

        {/* Email */}
        <div className="login-field-group">
          <label className="field-label" htmlFor="email">
            Business email
          </label>

          <div className="input-wrap">
            <Mail className="input-icon input-icon-left" size={20} />

            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="admin@workspace.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Password */}
        <div className="login-field-group">
          <label className="field-label" htmlFor="password">
            Password
          </label>

          <div className="input-wrap password-input-wrap">
            <LockKeyhole
              className="input-icon input-icon-left"
              size={20}
            />

            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />

            <button
              className="icon-button password-toggle"
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>

        {/* Forgot Password & Change Password Links */}
        <div className="flex items-center justify-between -mt-2 mb-4 px-1">
          <Link
            href="/forgot-password"
            className="text-sm font-semibold text-[#C8102E] transition-colors hover:text-[#9F0D24] hover:underline"
          >
            Forgot Password?
          </Link>

          <Link
            href="/change-password"
            className="text-sm font-semibold text-[#005F99] transition-colors hover:text-[#0B1E33] hover:underline"
          >
            Change Password
          </Link>
        </div>

        {/* Login Error */}
        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        {/* Login Submit Button */}
        <button
          className="primary-button login-submit"
          disabled={busy}
          type="submit"
        >
          <span>{busy ? "Signing in…" : "Sign in securely"}</span>
          {!busy && <ArrowRight size={18} />}
        </button>

        {/* Security Note */}
        <div className="secure-note">
          <ShieldCheck size={18} />
          <span>Secure, workspace-scoped access</span>
        </div>

        {/* Register Link */}
        <div className="login-register-link">
          <span>First time accessing Connect Hub?</span>

          <button type="button" onClick={openRegistration}>
            Register here
            <UserPlus size={15} />
          </button>
        </div>
      </form>

      {/* ================= REGISTRATION MODAL ================= */}

      {registerOpen && (
        <div
          className="fch-registration-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeRegistration();
          }}
        >
          <div
            className="fch-registration-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="registration-title"
          >
            {/* Modal Header */}
            <div className="fch-registration-header">
              <div className="fch-registration-heading-icon">
                <UserPlus size={22} />
              </div>

              <div className="fch-registration-heading-text">
                <span className="fch-registration-eyebrow">
                  ACCOUNT ACTIVATION
                </span>

                <h2 id="registration-title">Register your account</h2>

                <p>
                  Set a password for your authorised workspace account.
                </p>
              </div>

              <button
                type="button"
                className="fch-registration-close"
                onClick={closeRegistration}
                disabled={registerBusy}
                aria-label="Close registration"
              >
                <X size={20} />
              </button>
            </div>

            {/* Master User Verification Notice */}
            <div className="fch-registration-notice">
              <ShieldCheck size={18} />
              <p>
                Registration is available only to users already created in
                the Connect Hub User Master.
              </p>
            </div>

            {/* Registration Form */}
            <form
              className="fch-registration-form"
              onSubmit={handleRegister}
            >
              {/* Email */}
              <div className="fch-registration-field">
                <label htmlFor="reg-email">
                  Registered business email
                </label>

                <div className="fch-registration-input-wrap">
                  <Mail
                    size={19}
                    className="fch-registration-input-icon"
                  />

                  <input
                    id="reg-email"
                    type="email"
                    placeholder="Enter your User Master email"
                    value={registerEmail}
                    onChange={(e) => setRegisterEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>

                <span className="fch-registration-hint">
                  Use the email assigned to you in User Master.
                </span>
              </div>

              {/* New Password */}
              <div className="fch-registration-field">
                <label htmlFor="reg-password">Create password</label>

                <div className="fch-registration-input-wrap">
                  <LockKeyhole
                    size={19}
                    className="fch-registration-input-icon"
                  />

                  <input
                    id="reg-password"
                    type={showRegisterPassword ? "text" : "password"}
                    placeholder="Create your password"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="fch-registration-eye"
                    onClick={() =>
                      setShowRegisterPassword((prev) => !prev)
                    }
                    aria-label={
                      showRegisterPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showRegisterPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                <span className="fch-registration-hint">
                  Minimum 8 characters.
                </span>
              </div>

              {/* Confirm Password */}
              <div className="fch-registration-field">
                <label htmlFor="reg-confirm-password">
                  Confirm password
                </label>

                <div className="fch-registration-input-wrap">
                  <LockKeyhole
                    size={19}
                    className="fch-registration-input-icon"
                  />

                  <input
                    id="reg-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="fch-registration-eye"
                    onClick={() =>
                      setShowConfirmPassword((prev) => !prev)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* Registration Error */}
              {registerError && (
                <div className="fch-registration-error" role="alert">
                  {registerError}
                </div>
              )}

              {/* Registration Success */}
              {registerSuccess && (
                <div className="fch-registration-success" role="status">
                  <CheckCircle2 size={17} />
                  <span>{registerSuccess}</span>
                </div>
              )}

              {/* Modal Footer Buttons */}
              <div className="fch-registration-actions">
                <button
                  type="button"
                  className="fch-registration-clear"
                  onClick={clearRegistration}
                  disabled={registerBusy}
                >
                  Clear
                </button>

                <button
                  type="submit"
                  className="fch-registration-save"
                  disabled={registerBusy}
                >
                  <span>
                    {registerBusy ? "Saving..." : "Save & Register"}
                  </span>

                  {!registerBusy && <ArrowRight size={17} />}
                </button>
              </div>
            </form>

            {/* Footer */}
            <div className="fch-registration-footer">
              <ShieldCheck size={15} />
              <span>
                Secure account activation · Fortuna Connect Hub
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
