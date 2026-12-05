
import Image from "next/image";
import {
  ArrowUpRight,
  Boxes,
  ChartNoAxesCombined,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import LoginForm from "@/components/login-form";

export default function LoginPage() {
  return (
    <main className="fch-login-root">
      {/* Background atmosphere */}
      <div className="fch-bg-grid" />
      <div className="fch-glow fch-glow-red" />
      <div className="fch-glow fch-glow-blue" />
      <div className="fch-noise" />

      <div className="fch-login-layout">

        {/* LEFT: BRANDING */}
        <section className="fch-brand-section">

          <header className="fch-brand-header">
            <div className="fch-logo-wrap">
              <Image
                src="/brand/fortuna-logo.png"
                width={240}
                height={90}
                alt="Fortuna Global Supply Chain Systems"
                priority
              />
            </div>

            <div className="fch-product-label">
              <span className="fch-status-dot" />
              DIGITAL BUSINESS PLATFORM
            </div>
          </header>

          <div className="fch-brand-content">

            <div className="fch-eyebrow">
              <Sparkles size={15} />
              INTELLIGENT BUSINESS CONNECTIVITY
            </div>

           <h1 className="fch-hero-title">
  <span className="fch-line-one">
    Everything connected.
  </span>
  <br />
  <span className="fch-line-two">
    <span className="fch-hero-white">Business</span>{" "}
    <span className="fch-hero-gradient">accelerated.</span>
  </span>
</h1>

            <p className="fch-hero-description">
              A unified workspace for managing products, pricing, promotions
              and digital experiences across your connected business ecosystem.
            </p>

            {/* Connected platform orbit */}
            <div className="fch-orbit-container">

              <div className="fch-orbit orbit-one" />
              <div className="fch-orbit orbit-two" />
              <div className="fch-orbit orbit-three" />

              {/* Central Connect Hub identity */}
             
                {/* Central Connect Hub identity */}
<div className="fch-orbit-center">
  <div className="fch-center-inner">
    <Image
      src="/brand/connect-hub-logo.png"
      width={500}
      height={250}
      alt="Fortuna Connect Hub"
      priority
      className="fch-center-logo"
    />
  </div>
</div>

              {/* Orbit nodes */}
              <div className="fch-orbit-node node-one">
                <Boxes size={22} strokeWidth={1.8} />
              </div>

              <div className="fch-orbit-node node-two">
                <ChartNoAxesCombined size={22} strokeWidth={1.8} />
              </div>

              <div className="fch-orbit-node node-three">
                <Zap size={22} strokeWidth={1.8} />
              </div>

              <div className="fch-orbit-node node-four">
                <ShieldCheck size={22} strokeWidth={1.8} />
              </div>

              {/* Orbit labels */}
              <div className="fch-orbit-caption caption-one">
                PRODUCT
              </div>

              <div className="fch-orbit-caption caption-two">
                PRICING
              </div>

              <div className="fch-orbit-caption caption-three">
                PROMOTIONS
              </div>

              <div className="fch-orbit-caption caption-four">
                CONNECTIVITY
              </div>
            </div>

            {/* Platform features */}
            <div className="fch-feature-grid">

              <div className="fch-feature-card">
                <div className="fch-feature-icon red-icon">
                  <Boxes size={20} />
                </div>

                <div className="fch-feature-text">
                  <strong>Unified Management</strong>
                  <small>Centralised business content</small>
                </div>
              </div>

              <div className="fch-feature-card">
                <div className="fch-feature-icon blue-icon">
                  <ShieldCheck size={20} />
                </div>

                <div className="fch-feature-text">
                  <strong>Controlled Publishing</strong>
                  <small>Review. Approve. Publish.</small>
                </div>
              </div>

            </div>
          </div>

          {/* Left footer */}
          <footer className="fch-brand-footer">
            <span>FORTUNA GLOBAL SUPPLY CHAIN SYSTEMS</span>
            <span>BUILT FOR CONNECTED BUSINESS</span>
          </footer>
        </section>

        {/* RIGHT: LOGIN */}
        <section className="fch-auth-section">

          <div className="fch-auth-topbar">
            <span className="fch-topbar-label">
              WORKSPACE ACCESS
            </span>

            <div className="fch-demo-badge">
              <span />
              SECURE PORTAL
            </div>
          </div>

          <div className="fch-auth-main">

            <div className="fch-auth-card">
              <div className="fch-login-form-container">
                <LoginForm />
              </div>
            </div>

            <div className="fch-auth-bottom">
              <span>New to Connect Hub?</span>

              <span className="fch-contact-link">
                Contact your administrator
                <ArrowUpRight size={14} />
              </span>
            </div>

          </div>

          {/* Right footer */}
          <footer className="fch-auth-footer">
            <span>© 2026 Fortuna Global Supply Chain Systems</span>

            <span>
              CONNECT HUB <b>·</b> v1.0
            </span>
          </footer>

        </section>
      </div>
    </main>
  );
}
