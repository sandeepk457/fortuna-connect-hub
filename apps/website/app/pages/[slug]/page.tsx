
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Menu,
  X,
  ArrowRight,
  Droplets,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface PublishedPage {
  title: string;
  content_snapshot?: {
    title?: string;
    slug?: string;
    excerpt?: string;
    contentHtml?: string;
    content?: { body?: string };
    seoTitle?: string;
    seoDescription?: string;
    featuredImageUrl?: string;
    featuredMediaUrl?: string;
    featuredImageAltText?: string;
  };
}

export default function DynamicContentPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [page, setPage] = useState<PublishedPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    if (!slug) return;

    const controller = new AbortController();

    async function loadPage() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/storefront/fortuna/pages/${encodeURIComponent(slug)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(result.message || "Page not found.");
        }

        setPage(result.data);

        const snapshot = result.data.content_snapshot;

        document.title =
          snapshot?.seoTitle ||
          snapshot?.title ||
          result.data.title;

        if (snapshot?.seoDescription) {
          let meta = document.querySelector(
            'meta[name="description"]'
          );

          if (!meta) {
            meta = document.createElement("meta");
            meta.setAttribute("name", "description");
            document.head.appendChild(meta);
          }

          meta.setAttribute(
            "content",
            snapshot.seoDescription
          );
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load page."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadPage();

    return () => controller.abort();
  }, [slug]);

  if (loading) {
    return (
      <main className="about-loading">
        <div className="about-loader" />
        <p>Preparing your experience...</p>
      </main>
    );
  }

  if (error || !page) {
    return (
      <main className="about-error">
        <h1>Page Not Found</h1>
        <p>{error || "This page is not available."}</p>
        <a href="/">Back to Home <ArrowRight size={16} /></a>
      </main>
    );
  }

  const snapshot = page.content_snapshot;
  const html =
    snapshot?.contentHtml ||
    snapshot?.content?.body ||
    "";

  const image =
    snapshot?.featuredMediaUrl ||
    snapshot?.featuredImageUrl;

  const title = snapshot?.title || page.title;

  return (
    <main className="storefront about-page">

      {/* ANNOUNCEMENT */}
      <div className="announcement">
        <Sparkles size={14} />
        Discover refreshing moments with Jaipuria Beverages
      </div>

      {/* STOREFRONT HEADER */}
      <header className="site-header">
        <a className="brand" href="/" aria-label="Home">
          <img
            src="/brand/fortuna-logo.png"
            alt="Fortuna Global Supply Chain Systems"
            className="fortuna-logo"
          />
        </a>

        <nav className={mobileMenu ? "main-nav nav-open" : "main-nav"}>
          <a href="/">Home</a>
          <a href="/#shop">Shop drinks</a>
          <a href="/#offers">Offers</a>
          <a href="/#about">About</a>
        </nav>

        <div className="header-actions">
          <a href="/#shop" className="cart-button">
            Explore drinks <ArrowRight size={16} />
          </a>

          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle menu"
          >
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {/* PREMIUM PAGE HERO */}
      <section className="about-hero">
        <div className="about-hero-pattern" />

        <div className="about-hero-content">
          <div className="about-breadcrumb">
            <a href="/">Home</a>
            <span>/</span>
            <span>{title}</span>
          </div>

          <div className="about-eyebrow">
            <span />
            JAIPURIA BEVERAGES
          </div>

          <h1>{title}</h1>

          <p>
            {snapshot?.excerpt ||
              "Discover our beverage portfolio, explore exciting products and stay connected with our latest offerings."}
          </p>

          <a href="/#shop" className="about-primary-button">
            Explore our beverages
            <ArrowRight size={17} />
          </a>
        </div>

        {image ? (
          <div className="about-hero-image">
            <img
              src={image}
              alt={snapshot?.featuredImageAltText || title}
            />
          </div>
        ) : (
          <div className="about-hero-visual">
            <div className="about-orbit orbit-a" />
            <div className="about-orbit orbit-b" />
            <div className="about-water-drop">
              <Droplets size={85} strokeWidth={1.2} />
            </div>
            <div className="about-floating-card">
              <Sparkles size={17} />
              <span>Refreshment for every moment</span>
            </div>
          </div>
        )}
      </section>

      {/* BENEFITS */}
      <section className="about-benefits">
        <div>
          <Droplets />
          <span>
            <b>Explore our portfolio</b>
            <small>Discover beverage choices</small>
          </span>
        </div>

        <div>
          <ShieldCheck />
          <span>
            <b>Connected experience</b>
            <small>Simple product discovery</small>
          </span>
        </div>

        <div>
          <Sparkles />
          <span>
            <b>Latest offerings</b>
            <small>Stay updated with offers</small>
          </span>
        </div>
      </section>

      {/* DYNAMIC PUBLISHED CONTENT */}
      <section className="about-content-section">
        <div className="about-content-heading">
          <div className="eyebrow dark-eyebrow">
            DISCOVER JAIPURIA
          </div>
          <h2>Our story, <em>your experience.</em></h2>
        </div>

        <article
          className="website-content"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </section>

      {/* CTA */}
      <section className="about-cta">
        <div>
          <span className="eyebrow">EXPLORE MORE</span>
          <h2>Find your next favourite refreshment.</h2>
          <p>
            Explore our beverage portfolio and discover our latest offerings.
          </p>
        </div>

        <a href="/#shop" className="about-primary-button">
          Explore beverages <ArrowRight size={17} />
        </a>
      </section>

      {/* FOOTER */}
      <footer className="site-footer">
        <a className="footer-brand" href="/" aria-label="Home">
          <img
            src="/brand/connect-hub-logo.png"
            alt="Fortuna Connect Hub"
            className="connect-hub-logo"
          />
        </a>

        <span>
          © 2026 Fortuna Global Supply Chain Systems ·
          Jaipuria Beverages Demo
        </span>

        <a href="/">Back to Home ↑</a>
      </footer>

    </main>
  );
}
