
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Download,
  Plus,
  ShieldCheck,
  ExternalLink,
  Globe,
  CheckCircle2,
  Copy,
} from "lucide-react";
import type { NavigationItem } from "@/lib/navigation";

type Props = {
  item: NavigationItem & { group?: string };
  pathname: string;
};

type WorkspaceData = {
  description: string;
  fields: string[];
  rows: string[][];
  action?: string;
};

const PRODUCTION_STOREFRONT_URL =
  process.env.NEXT_PUBLIC_STOREFRONT_URL?.trim() ||
  "https://pepsico-storefront.vercel.app";

const LOCAL_STOREFRONT_URL =
  process.env.NEXT_PUBLIC_STOREFRONT_LOCAL_URL?.trim() ||
  "http://localhost:3001";

function normalizeWebsiteUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }

    return parsed.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
}

const samples: Record<string, WorkspaceData> = {
  "/products": {
    description:
      "Create, maintain and publish product information for the connected PepsiCo website.",
    fields: ["SKU", "Product", "Pack", "Category", "Status"],
    rows: [
      ["PEP-330", "Pepsi Cola", "330 ml Can", "Cola", "Published"],
      ["PEP-500", "Pepsi Cola", "500 ml Bottle", "Cola", "Published"],
      ["MD-750", "Mountain Dew", "750 ml Bottle", "Citrus", "Draft"],
      ["7UP-250", "7UP", "250 ml Can", "Lemon-lime", "Published"],
    ],
    action: "Add product",
  },

  "/categories": {
    description: "Organise products into storefront categories for easy browsing.",
    fields: ["Category", "Products", "Status"],
    rows: [
      ["Cola", "12", "Active"],
      ["Citrus", "08", "Active"],
      ["Water", "04", "Active"],
    ],
    action: "Add category",
  },

  "/pricing": {
    description: "Manage product prices and preview changes before publishing.",
    fields: ["SKU", "Product", "Current Price", "Draft Price", "Status"],
    rows: [
      ["PEP-330", "Pepsi Cola 330 ml", "₹35", "₹35", "Published"],
      ["PEP-500", "Pepsi Cola 500 ml", "₹40", "₹35", "Draft change"],
      ["MD-750", "Mountain Dew 750 ml", "₹45", "₹45", "Published"],
    ],
    action: "Update pricing",
  },

  "/promotions": {
    description:
      "Create promotional campaigns, select products, set offer terms and validity.",
    fields: ["Campaign", "Offer", "Validity", "Products", "Status"],
    rows: [
      ["Summer Refresh", "Buy 2 Get 1", "Jun 1 – Jun 30", "8", "Active"],
      ["Weekend Chill", "10% off", "Fri – Sun", "12", "Draft"],
      ["Festive Combo", "Combo savings", "Scheduled dates", "5", "Scheduled"],
    ],
    action: "Create promotion",
  },

  "/banners": {
    description: "Manage campaign artwork, hero banners and call-to-action content.",
    fields: ["Banner", "Placement", "Campaign", "Status"],
    rows: [
      ["Summer Refresh Hero", "Homepage", "Summer Refresh", "Published"],
      ["Weekend Offers", "Promotions", "Weekend Chill", "Draft"],
    ],
    action: "Create banner",
  },

  "/content": {
    description: "Maintain informational content blocks used by the storefront.",
    fields: ["Page / Section", "Last updated", "Status"],
    rows: [
      ["About Us", "Nov 25, 2026", "Published"],
      ["Contact Information", "Nov 24, 2026", "Published"],
      ["Store Locator", "Nov 22, 2026", "Draft"],
    ],
    action: "Create content",
  },

  "/publishing": {
    description: "Review draft changes, preview them and publish approved updates.",
    fields: ["Version", "Changes", "Created", "Status"],
    rows: [
      ["CH-0019", "4 products · 2 prices", "Today", "Ready to publish"],
      ["CH-0018", "Homepage banner", "Yesterday", "Published"],
      ["CH-0017", "Promotion update", "Nov 24", "Published"],
    ],
    action: "Publish selected changes",
  },

  "/publishing/preview": {
    description:
      "Open the connected PepsiCo storefront in the current environment.",
    fields: ["Connection", "Website", "Environment", "Status"],
    rows: [
      ["PepsiCo Storefront", "Connected website", "Auto detected", "Ready"],
    ],
  },

  "/publishing/schedule": {
    description:
      "Plan when selected content, prices or promotions should be published.",
    fields: ["Scheduled item", "Publish date", "Channel", "Status"],
    rows: [
      ["Summer Refresh", "Jun 1, 2027", "Website", "Scheduled"],
      ["Weekend Chill", "May 29, 2027", "Website", "Draft"],
    ],
    action: "Schedule publishing",
  },

  "/publishing/history": {
    description: "Review previous published snapshots and restore prior versions.",
    fields: ["Version", "Published by", "Timestamp", "Items", "Status"],
    rows: [
      ["CH-0018", "Admin User", "Nov 26 · 04:35 PM", "6 changes", "Published"],
      ["CH-0017", "Admin User", "Nov 24 · 02:20 PM", "3 changes", "Published"],
    ],
  },

  "/analytics": {
    description:
      "Demo insights for product views, offer engagement and storefront performance.",
    fields: ["Metric", "Sample value", "Period"],
    rows: [
      ["Product views", "2,840", "Last 7 days"],
      ["Promotion clicks", "416", "Last 7 days"],
      ["Top product", "Pepsi Cola 500 ml", "Last 7 days"],
    ],
  },

  "/reports": {
    description:
      "Download summary reports for catalogue, price changes and promotional performance.",
    fields: ["Report", "Description", "Status"],
    rows: [
      ["Product catalogue", "Published product list", "Available in demo"],
      ["Price change history", "Recent price changes", "Sample data"],
      ["Promotion performance", "Offer engagement", "Sample data"],
    ],
    action: "Export report",
  },

  "/audit": {
    description:
      "Track who changed product details, prices, promotions or publishing settings.",
    fields: ["Time", "User", "Action", "Reference"],
    rows: [
      ["Today · 09:42", "Demo Admin", "Price changed", "PEP-500"],
      ["Today · 09:18", "Demo Admin", "Promotion edited", "Summer Refresh"],
      ["Yesterday", "Demo Admin", "Banner published", "Homepage Hero"],
    ],
  },

  "/users": {
    description:
      "Manage workspace access and role assignments for authorised users.",
    fields: ["User", "Email", "Role", "Status"],
    rows: [
      ["Demo Admin", "admin@fortuna.demo", "Administrator", "Active"],
      ["Content Editor", "editor@fortuna.demo", "Content Editor", "Invite pending"],
    ],
    action: "Invite user",
  },

  "/integration": {
    description:
      "Configure and monitor the demo website connection and publishing endpoint.",
    fields: ["Connection", "Target", "Last sync", "Status"],
    rows: [
      ["PepsiCo Demo Website", "Public storefront", "Not checked", "Configured"],
      ["Public Catalog API", "Read-only snapshot", "Not configured", "Pending"],
    ],
  },

  "/settings": {
    description:
      "Configure workspace name, branding, locale and publishing preferences.",
    fields: ["Setting", "Value", "Status"],
    rows: [
      ["Workspace", "PepsiCo · Jaipuria Beverages", "Configured"],
      ["Currency", "INR ₹", "Configured"],
      ["Publishing mode", "Manual publish", "Demo"],
    ],
    action: "Edit settings",
  },
};

export default function ModuleWorkspace({ item, pathname }: Props) {
  const data = samples[pathname] ?? {
    description: `${item.label} workspace foundation. Module workflows will be connected as development progresses.`,
    fields: ["Item", "Description", "Status"],
    rows: [],
    action: `Create ${item.label}`,
  };

  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState(false);
  const [storefrontUrl, setStorefrontUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const isWebsitePreview = pathname === "/publishing/preview";

  // Detect local or production environment only after mounting.
  // This prevents server/client hydration mismatches.
  useEffect(() => {
    const hostname = window.location.hostname;

    const isLocalHost =
      hostname === "localhost" ||
      hostname === "127.0.0.1";

    const configuredUrl = isLocalHost
      ? LOCAL_STOREFRONT_URL
      : PRODUCTION_STOREFRONT_URL;

    setStorefrontUrl(normalizeWebsiteUrl(configuredUrl));
  }, []);

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return data.rows;

    return data.rows.filter((row) =>
      row.some((value) => value.toLowerCase().includes(query)),
    );
  }, [data.rows, search]);

  function openWebsitePreview() {
    if (!storefrontUrl) return;

    window.open(storefrontUrl, "_blank", "noopener,noreferrer");
  }

  async function copyWebsiteUrl() {
    if (!storefrontUrl || !navigator.clipboard) return;

    try {
      await navigator.clipboard.writeText(storefrontUrl);
      setCopied(true);

      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function exportCsv() {
    const csv = [data.fields, ...rows]
      .map((row) =>
        row
          .map((value) => `"${value.replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\r\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `connect-hub-${pathname.replaceAll("/", "-")}.csv`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="page-stack website-preview-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow-row">
            <span className="eyebrow">
              {item.group?.toUpperCase() ?? "WORKSPACE"}
            </span>

           
          </div>

          <h1>{item.label}</h1>
          <p>{data.description}</p>
        </div>

        {data.action && !isWebsitePreview && (
          <button
            className="primary-button"
            type="button"
            onClick={() => setNotice(true)}
          >
            <Plus size={16} />
            {data.action}
          </button>
        )}
      </section>

      {isWebsitePreview && (
        <section className="surface-card website-preview-card">
          <div className="website-preview-topline">
            <div className="website-preview-brand">
              <span className="website-preview-icon">
                <Globe size={23} />
              </span>

              <div>
                <div className="website-preview-title-row">
                  <h2>Connected Website</h2>

                  <span className="website-connected-badge">
                    <CheckCircle2 size={14} />
                    Connected
                  </span>
                </div>

                <p>PepsiCo · Jaipuria Beverages</p>
              </div>
            </div>

            <span className="website-environment-badge">
              {!storefrontUrl
                ? "Detecting environment"
                : storefrontUrl.startsWith("http://localhost")
                  ? "Local environment"
                  : "Production environment"}
            </span>
          </div>

          <div className="website-url-panel">
            <div>
              <span className="website-url-label">STOREFRONT URL</span>

              <p className="website-url-value">
                {storefrontUrl || "Detecting website environment…"}
              </p>
            </div>

            <button
              className="secondary-button website-copy-button"
              type="button"
              onClick={copyWebsiteUrl}
              disabled={!storefrontUrl}
              aria-label="Copy storefront URL"
            >
              <Copy size={15} />
              {copied ? "Copied" : "Copy URL"}
            </button>
          </div>

          <div className="website-preview-footer">
            <p>
              “Access your connected storefront using the environment-specific URL. Local development and production environments are automatically configured for seamless website preview.”
            </p>

            <button
              className="primary-button"
              type="button"
              onClick={openWebsitePreview}
              disabled={!storefrontUrl}
            >
              <ExternalLink size={16} />
              Open Storefront
            </button>
          </div>
        </section>
      )}

      {notice && (
        <div className="inline-workflow-note">
          <ShieldCheck size={17} />

          <div>
            <b>Demo workflow interaction</b>

            <p>
              This action is currently a UI placeholder. Database persistence
              and production publishing controls will be implemented in the
              next phase.
            </p>
          </div>
        </div>
      )}

      {!isWebsitePreview && (
        <section className="surface-card recent-sales-card">
          <div className="section-card-heading">
            <div>
              <h2>{item.label} workspace</h2>
              <p>Illustrative sample data · Connect Hub foundation</p>
            </div>

            <button
              className="secondary-button"
              type="button"
              onClick={exportCsv}
            >
              <Download size={15} />
              Export CSV
            </button>
          </div>

          <div className="checkout-search">
            <Search size={16} />

            <input
              placeholder="Search sample records…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {data.fields.map((field) => (
                    <th key={field}>{field}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.map((row, index) => (
                  <tr key={`${pathname}-${index}`}>
                    {row.map((value, columnIndex) => (
                      <td key={`${pathname}-${index}-${columnIndex}`}>
                        {columnIndex === 0 ? (
                          <b className="table-primary">{value}</b>
                        ) : (
                          value
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>

            {rows.length === 0 && (
              <div className="checkout-empty">
                <b>No records found</b>

                <p>
                  {search.trim()
                    ? "Try a different search term."
                    : "Records will appear when this module is connected."}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {!isWebsitePreview && (
        <div className="foundation-note">
          <span className="note-dot" />

          <span>
            <b>Foundation mode:</b> displayed records in this workspace are
            illustrative sample data, not connected production records.
          </span>
        </div>
      )}
    </div>
  );
}
