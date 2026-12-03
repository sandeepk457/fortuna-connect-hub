"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  UserRound,
  Mail,
  LockKeyhole,
  Building2,
  CheckCircle2,
} from "lucide-react";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the terms to continue.");
      return;
    }

    setBusy(true);

    try {
      // Registration API will be connected in the next development phase.
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          username,
          email,
          company,
          password,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.error || "Registration failed. Please try again."
        );
      }

      setSuccess("Your account has been created successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration service is currently unavailable."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="fch-register-root">
      {/* Background */}
      <div className="fch-bg-grid" />
      <div className="fch-glow fch-glow-red" />
      <div className="fch-glow fch-glow-blue" />
      <div className="fch-noise" />

      <div className="fch-register-layout">
        {/* Branding */}
        <section className="fch-register-brand">
          <div className="fch-register-brand-content">
            <div className="fch-register-brand-top">
              <div className="fch-register-brand-logo">
                <img
                  src="/brand/fortuna-logo.png"
                  alt="Fortuna Global Supply Chain Systems"
                />
              </div>

              <span className="fch-register-platform-label">
                <span className="fch-status-dot" />
                DIGITAL BUSINESS PLATFORM
              </span>
            </div>

            <div className="fch-register-hero">
              <span className="fch-register-eyebrow">
                <UserRound size={15} />
                WORKSPACE REGISTRATION
              </span>

              <h1>
                Join your
                <br />
                business <span>ecosystem.</span>
              </h1>

              <p>
                Create your Connect Hub account and access a unified workspace
                for connected business operations, products, pricing and
                promotions.
              </p>
            </div>

            <div className="fch-register-benefits">
              <div className="fch-register-benefit">
                <div className="fch-register-benefit-icon">
                  <CheckCircle2 size={19} />
                </div>
                <div>
                  <strong>Centralised Workspace</strong>
                  <span>One platform for connected operations</span>
                </div>
              </div>

              <div className="fch-register-benefit">
                <div className="fch-register-benefit-icon blue">
                  <LockKeyhole size={19} />
                </div>
                <div>
                  <strong>Secure Account Access</strong>
                  <span>Protected workspace authentication</span>
                </div>
              </div>
            </div>
          </div>

          <footer className="fch-register-brand-footer">
            FORTUNA GLOBAL SUPPLY CHAIN SYSTEMS
          </footer>
        </section>

        {/* Registration form */}
        <section className="fch-register-form-section">
          <div className="fch-register-topbar">
            <span>ACCOUNT SETUP</span>
            <div className="fch-demo-badge">
              <span />
              SECURE REGISTRATION
            </div>
          </div>

          <div className="fch-register-form-area">
            <div className="fch-register-card">
              <div className="fch-register-heading">
                <h2>Create your account</h2>
                <p>Enter your details to set up your workspace account.</p>
              </div>

              <form className="fch-register-form" onSubmit={handleSubmit}>
                {/* Full name */}
                <div className="fch-register-field">
                  <label htmlFor="fullName">Full name</label>
                  <div className="fch-register-input-wrap">
                    <UserRound size={19} className="fch-register-input-icon" />
                    <input
                      id="fullName"
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

                {/* Username */}
                <div className="fch-register-field">
                  <label htmlFor="username">Username</label>
                  <div className="fch-register-input-wrap">
                    <UserRound size={19} className="fch-register-input-icon" />
                    <input
                      id="username"
                      type="text"
                      placeholder="Choose a username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      minLength={3}
                      required
                    />
                  </div>
                </div>

                {/* Business email */}
                <div className="fch-register-field">
                  <label htmlFor="registerEmail">Business email</label>
                  <div className="fch-register-input-wrap">
                    <Mail size={19} className="fch-register-input-icon" />
                    <input
                      id="registerEmail"
                      type="email"
                      placeholder="name@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                {/* Company */}
                <div className="fch-register-field">
                  <label htmlFor="company">Company / Organisation</label>
                  <div className="fch-register-input-wrap">
                    <Building2
                      size={19}
                      className="fch-register-input-icon"
                    />
                    <input
                      id="company"
                      type="text"
                      placeholder="Company name"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      autoComplete="organization"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="fch-register-field">
                  <label htmlFor="registerPassword">Password</label>
                  <div className="fch-register-input-wrap">
                    <LockKeyhole
                      size={19}
                      className="fch-register-input-icon"
                    />
                    <input
                      id="registerPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                    <button
                      type="button"
                      className="fch-register-password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                {/* Confirm password */}
                <div className="fch-register-field">
                  <label htmlFor="confirmPassword">Confirm password</label>
                  <div className="fch-register-input-wrap">
                    <LockKeyhole
                      size={19}
                      className="fch-register-input-icon"
                    />
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className="fch-register-password-toggle"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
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

                {/* Terms */}
                <label className="fch-register-terms">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                  />
                  <span>
                    I agree to the platform terms and account usage policies.
                  </span>
                </label>

                {/* Messages */}
                {error && (
                  <div className="fch-register-error" role="alert">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="fch-register-success" role="status">
                    {success}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  className="fch-register-submit"
                  disabled={busy}
                >
                  <span>{busy ? "Creating account..." : "Create account"}</span>
                  {!busy && <ArrowRight size={18} />}
                </button>
              </form>

              <div className="fch-register-signin">
                Already have an account?
                <Link href="/login">Sign in</Link>
              </div>
            </div>
          </div>

          <footer className="fch-register-footer">
            <span>© 2026 Fortuna Global Supply Chain Systems</span>
            <span>CONNECT HUB · v1.0</span>
          </footer>
        </section>
      </div>
    </main>
  );
}