
"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  CheckCircle2,
} from "lucide-react";

type Invitation = {
  fullName?: string;
  username?: string;
  email?: string;
  role?: string;
  expiresAt?: string;
};

export default function RegisterPage() {
  const [token, setToken] = useState("");
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const invitationToken = new URLSearchParams(
      window.location.search
    ).get("token");

    if (!invitationToken) {
      setError("Invitation token is missing. Please use the link from your invitation email.");
      setLoading(false);
      return;
    }

    setToken(invitationToken);

    async function validateInvitation() {
      try {
        const response = await fetch(
          `/api/backend/auth/invitations/validate/${encodeURIComponent(invitationToken!)}`,
          { method: "GET", cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
          throw new Error(
            result.message || result.error || "This invitation is invalid or has expired."
          );
        }

        const data = result.data ?? result;
        const user = data.user ?? data;

        if (!user.email) {
          throw new Error("Invitation details could not be loaded.");
        }

        setInvitation({
          fullName: user.fullName ?? user.full_name ?? user.name,
          username: user.username,
          email: user.email,
          role: user.role,
          expiresAt: data.expiresAt ?? data.expires_at,
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to validate your invitation."
        );
      } finally {
        setLoading(false);
      }
    }

    validateInvitation();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!token || !invitation) {
      setError("A valid invitation is required.");
      return;
    }

    if (password.length < 8 || password.length > 72) {
      setError("Password must contain between 8 and 72 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/backend/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || result.error || "Account activation failed."
        );
      }

      setSuccess("Your password has been created and your account is active. Redirecting to login...");

      window.setTimeout(() => {
        window.location.href = "/login";
      }, 1800);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration service is unavailable."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="fch-register-root">
      <div className="fch-bg-grid" />
      <div className="fch-glow fch-glow-red" />
      <div className="fch-glow fch-glow-blue" />
      <div className="fch-noise" />

      <div className="fch-register-layout">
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
                WORKSPACE INVITATION
              </span>
              <h1>
                Activate your
                <br />
                business <span>account.</span>
              </h1>
              <p>
                Create your secure password to access your
                Fortuna Connect Hub workspace.
              </p>
            </div>

            <div className="fch-register-benefits">
              <div className="fch-register-benefit">
                <div className="fch-register-benefit-icon">
                  <CheckCircle2 size={19} />
                </div>
                <div>
                  <strong>Secure Account Activation</strong>
                  <span>Invitation-based registration</span>
                </div>
              </div>
              <div className="fch-register-benefit">
                <div className="fch-register-benefit-icon blue">
                  <LockKeyhole size={19} />
                </div>
                <div>
                  <strong>Protected Workspace</strong>
                  <span>Individual user authentication</span>
                </div>
              </div>
            </div>
          </div>

          <footer className="fch-register-brand-footer">
            FORTUNA GLOBAL SUPPLY CHAIN SYSTEMS
          </footer>
        </section>

        <section className="fch-register-form-section">
          <div className="fch-register-topbar">
            <span>ACCOUNT ACTIVATION</span>
            <div className="fch-demo-badge">
              <span />
              SECURE REGISTRATION
            </div>
          </div>

          <div className="fch-register-form-area">
            <div className="fch-register-card">
              <div className="fch-register-heading">
                <h2>Create your password</h2>
                <p>Verify your invitation and activate your account.</p>
              </div>

              {loading ? (
                <p>Validating your invitation...</p>
              ) : invitation ? (
                <>
                  <div className="fch-register-field">
                    <label>Invited user</label>
                    <div className="fch-register-input-wrap">
                      <UserRound size={19} className="fch-register-input-icon" />
                      <input
                        value={invitation.fullName || invitation.username || ""}
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="fch-register-field">
                    <label>Business email</label>
                    <div className="fch-register-input-wrap">
                      <Mail size={19} className="fch-register-input-icon" />
                      <input value={invitation.email || ""} readOnly />
                    </div>
                  </div>

                  {invitation.role && (
                    <div className="fch-register-field">
                      <label>Assigned role</label>
                      <div className="fch-register-input-wrap">
                        <input value={invitation.role.replaceAll("_", " ")} readOnly />
                      </div>
                    </div>
                  )}

                  <form className="fch-register-form" onSubmit={handleSubmit}>
                    <div className="fch-register-field">
                      <label htmlFor="registerPassword">Create password</label>
                      <div className="fch-register-input-wrap">
                        <LockKeyhole size={19} className="fch-register-input-icon" />
                        <input
                          id="registerPassword"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          minLength={8}
                          maxLength={72}
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="fch-register-password-toggle"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                        </button>
                      </div>
                    </div>

                    <div className="fch-register-field">
                      <label htmlFor="confirmPassword">Confirm password</label>
                      <div className="fch-register-input-wrap">
                        <LockKeyhole size={19} className="fch-register-input-icon" />
                        <input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm your password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="fch-register-password-toggle"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          aria-label="Toggle confirmation visibility"
                        >
                          {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                        </button>
                      </div>
                    </div>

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

                    <button
                      type="submit"
                      className="fch-register-submit"
                      disabled={busy}
                    >
                      <span>{busy ? "Activating account..." : "Create password & activate"}</span>
                      {!busy && <ArrowRight size={18} />}
                    </button>
                  </form>
                </>
              ) : (
                <div className="fch-register-error" role="alert">
                  {error || "This invitation is not valid."}
                </div>
              )}

              {!invitation && error && (
                <div className="fch-register-signin">
                  Need a new invitation? Contact your administrator.
                </div>
              )}

              <div className="fch-register-signin">
                Already have an account? <Link href="/login">Sign in</Link>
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
