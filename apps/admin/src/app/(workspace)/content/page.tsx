
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  FileText,
  Globe,
  Eye,
  Save,
  Send,
  Trash2,
  ArrowLeft,
  RefreshCw,
  Clock,
  CheckCircle2,
  Archive,
  Pencil,
  ExternalLink,
  Image as ImageIcon,
  X,
} from "lucide-react";

type PageStatus = "draft" | "scheduled" | "published" | "archived";

type WebsitePage = {
  id: string;
  tenant_id?: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: Record<string, unknown>;
  content_html: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
  featured_image_id: string | null;
  featured_image_url: string | null;
  status: PageStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type PageStats = {
  total_pages: number;
  draft_pages: number;
  scheduled_pages: number;
  published_pages: number;
  archived_pages: number;
};

type PagePayload = {
  title: string;
  slug: string;
  excerpt: string | null;
  content: Record<string, unknown>;
  contentHtml: string;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string | null;
  featuredImageId: string | null;
  featuredImageUrl: string | null;
};

const EMPTY_STATS: PageStats = {
  total_pages: 0,
  draft_pages: 0,
  scheduled_pages: 0,
  published_pages: 0,
  archived_pages: 0,
};

const initialForm = {
  title: "",
  slug: "",
  excerpt: "",
  contentHtml: "",
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "",
  featuredImageId: "",
  featuredImageUrl: "",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function getApiData<T>(result: any): T {
  if (result?.success === false) {
    throw new Error(result.message || "API request failed.");
  }

  return result?.data as T;
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`/api/backend/websites${endpoint}`, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message || `Request failed (${response.status})`
    );
  }

  return getApiData<T>(result);
}

export default function WebsiteContentPage() {
  const [pages, setPages] = useState<WebsitePage[]>([]);
  const [stats, setStats] = useState<PageStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedPage, setSelectedPage] = useState<WebsitePage | null>(null);
  const [editing, setEditing] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [form, setForm] = useState(initialForm);

  const loadPages = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        status: statusFilter,
        limit: "100",
        offset: "0",
      });

      const result = await apiRequest<{
        pages: WebsitePage[];
        total: number;
        stats: PageStats;
      }>(`?${params.toString()}`);

      setPages(result.pages || []);
      setStats(result.stats || EMPTY_STATS);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPages();
    }, 250);

    return () => clearTimeout(timer);
  }, [loadPages]);

  const updateForm = (field: keyof typeof initialForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const openNewPage = () => {
    setSelectedPage(null);
    setForm(initialForm);
    setIsNew(true);
    setEditing(true);
    setPreviewOpen(false);
    setError("");
    setSuccess("");
  };

  const openPage = async (page: WebsitePage) => {
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const detail = await apiRequest<WebsitePage>(`/${page.id}`);

      setSelectedPage(detail);
      setForm({
        title: detail.title || "",
        slug: detail.slug || "",
        excerpt: detail.excerpt || "",
        contentHtml:
          detail.content_html ||
          String(detail.content?.body ?? ""),
        seoTitle: detail.seo_title || "",
        seoDescription: detail.seo_description || "",
        seoKeywords: detail.seo_keywords || "",
        featuredImageId: detail.featured_image_id || "",
        featuredImageUrl: detail.featured_image_url || "",
      });

      setIsNew(false);
      setEditing(detail.status !== "published");
      setPreviewOpen(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const closeEditor = () => {
    setSelectedPage(null);
    setEditing(false);
    setIsNew(false);
    setPreviewOpen(false);
    setForm(initialForm);
    setError("");
    setSuccess("");
  };

  const buildPayload = (): PagePayload => ({
    title: form.title.trim(),
    slug: slugify(form.slug),
    excerpt: form.excerpt.trim() || null,
    content: {
      body: form.contentHtml,
    },
    contentHtml: form.contentHtml,
    seoTitle: form.seoTitle.trim() || null,
    seoDescription: form.seoDescription.trim() || null,
    seoKeywords: form.seoKeywords.trim() || null,
    featuredImageId: form.featuredImageId.trim() || null,
    featuredImageUrl: form.featuredImageUrl.trim() || null,
  });

  const savePage = async () => {
    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Please enter a page title.");
      return;
    }

    if (!slugify(form.slug)) {
      setError("Please enter a valid page slug.");
      return;
    }

    if (!form.contentHtml.trim()) {
      setError("Please add some page content.");
      return;
    }

    setSaving(true);

    try {
      const payload = buildPayload();

      if (isNew) {
        const created = await apiRequest<WebsitePage>("", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSelectedPage(created);
        setIsNew(false);
        setEditing(true);
        setSuccess("Page saved successfully as Draft.");
      } else if (selectedPage) {
        const updated = await apiRequest<WebsitePage>(
          `/${selectedPage.id}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );

        setSelectedPage(updated);
        setSuccess("Page changes saved successfully.");
      }

      await loadPages();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (status: PageStatus) => {
    if (!selectedPage) return;

    const confirmation =
      status === "published"
        ? "Change this page status to Published? This updates the Connect Hub record only; it does not sync the live website."
        : `Change page status to ${status}?`;

    if (!window.confirm(confirmation)) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await apiRequest<WebsitePage>(
        `/${selectedPage.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setSelectedPage(updated);
      setEditing(updated.status !== "published");

      setForm({
        title: updated.title || "",
        slug: updated.slug || "",
        excerpt: updated.excerpt || "",
        contentHtml:
          updated.content_html ||
          String(updated.content?.body ?? ""),
        seoTitle: updated.seo_title || "",
        seoDescription: updated.seo_description || "",
        seoKeywords: updated.seo_keywords || "",
        featuredImageId: updated.featured_image_id || "",
        featuredImageUrl: updated.featured_image_url || "",
      });

      setSuccess(`Page status changed to ${status}.`);
      await loadPages();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deletePage = async () => {
    if (!selectedPage) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this page? This action cannot be undone."
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      await apiRequest(`/${selectedPage.id}`, {
        method: "DELETE",
      });

      closeEditor();
      setSuccess("Page deleted successfully.");
      await loadPages();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const counts = useMemo(
    () => [
      {
        label: "Total Pages",
        value: stats.total_pages,
        icon: FileText,
        color: "text-slate-700",
        bg: "bg-slate-100",
      },
      {
        label: "Draft",
        value: stats.draft_pages,
        icon: Pencil,
        color: "text-amber-700",
        bg: "bg-amber-50",
      },
      {
        label: "Published",
        value: stats.published_pages,
        icon: CheckCircle2,
        color: "text-emerald-700",
        bg: "bg-emerald-50",
      },
      {
        label: "Scheduled",
        value: stats.scheduled_pages,
        icon: Clock,
        color: "text-blue-700",
        bg: "bg-blue-50",
      },
    ],
    [stats]
  );

  const statusStyle: Record<PageStatus, string> = {
    draft: "bg-amber-50 text-amber-700",
    scheduled: "bg-blue-50 text-blue-700",
    published: "bg-emerald-50 text-emerald-700",
    archived: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="fc-content-page min-h-screen bg-[#f7f8fa] p-4 md:p-7">
      <div className="mx-auto max-w-[1500px] space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
              <span>Content</span>
              <span>/</span>
              <span className="font-medium text-slate-700">
                Website Content Creation
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Website Content Creation
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Create, edit and manage your website pages from Connect Hub.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
              <Globe size={15} className="text-[#005F99]" />
              Website content workspace
            </div>

            {!editing && (
              <button
                onClick={openNewPage}
                className="flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#a80d26]"
              >
                <Plus size={17} />
                Create New Page
              </button>
            )}
          </div>
        </div>

        {/* Notifications */}
        {(error || success) && (
          <div
            className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            <span>{error || success}</span>
            <button
              onClick={() => {
                setError("");
                setSuccess("");
              }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Stats */}
        {!editing && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {counts.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className={`fc-kpi-card fc-kpi-${item.label.toLowerCase().replace(/\s+/g, "-")} rounded-xl p-5 shadow-sm`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">
                      {item.label}
                    </span>
                    <div className={`rounded-lg p-2 ${item.bg}`}>
                      <Icon size={17} className={item.color} />
                    </div>
                  </div>
                  <div className="mt-3 text-2xl font-bold text-slate-900">
                    {item.value}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Editor */}
        {editing && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={closeEditor}
                className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft size={17} />
                Back to Pages
              </button>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setPreviewOpen(!previewOpen)}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Eye size={16} />
                  {previewOpen ? "Hide Preview" : "Preview"}
                </button>

                <button
                  onClick={savePage}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a80d26] disabled:opacity-60"
                >
                  <Save size={16} />
                  {saving ? "Saving..." : "Save Draft"}
                </button>
              </div>
            </div>

            {selectedPage?.status === "published" && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                This page is Published and locked for editing. Create a separate
                draft page if you need to prepare new content.
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
              {/* Main editor */}
              <div className="space-y-5">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-5">
                    <h2 className="font-semibold text-slate-900">
                      Page Details
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Add the title, URL and content for your website page.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Page Title *
                      </label>
                      <input
                        value={form.title}
                        disabled={!editing}
                        onChange={(e) => {
                          const value = e.target.value;
                          setForm((current) => ({
                            ...current,
                            title: value,
                            slug:
                              !current.slug ||
                              current.slug === slugify(current.title)
                                ? slugify(value)
                                : current.slug,
                          }));
                        }}
                        placeholder="e.g. About Us"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99] disabled:bg-slate-50"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Page URL Slug *
                      </label>
                      <div className="flex items-center rounded-lg border border-slate-200 focus-within:border-[#005F99]">
                        <span className="border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
                          /
                        </span>
                        <input
                          value={form.slug}
                          disabled={!editing}
                          onChange={(e) => updateForm("slug", slugify(e.target.value))}
                          placeholder="about-us"
                          className="w-full rounded-lg px-3 py-2.5 text-sm outline-none disabled:bg-slate-50"
                        />
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Lowercase letters, numbers and hyphens only.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Short Description
                      </label>
                      <textarea
                        value={form.excerpt}
                        disabled={!editing}
                        onChange={(e) => updateForm("excerpt", e.target.value)}
                        rows={3}
                        placeholder="Enter a short summary of this page..."
                        className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99] disabled:bg-slate-50"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4">
                    <h2 className="font-semibold text-slate-900">
                      Page Content
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Enter HTML content for the page body. Preview it before saving.
                    </p>
                  </div>

                  <textarea
                    value={form.contentHtml}
                    disabled={!editing}
                    onChange={(e) => updateForm("contentHtml", e.target.value)}
                    rows={18}
                    spellCheck={false}
                    placeholder="<section>
  <h1>Welcome to our website</h1>
  <p>Write your website content here...</p>
</section>"
                    className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-sm leading-6 text-slate-800 outline-none focus:border-[#005F99] disabled:opacity-70"
                  />

                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                    <span>HTML content editor</span>
                    <span>{form.contentHtml.length} characters</span>
                  </div>
                </section>

                {previewOpen && (
                  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
                      <h2 className="font-semibold text-slate-900">
                        Content Preview
                      </h2>
                      <button
                        onClick={() => setPreviewOpen(false)}
                        className="text-slate-400 hover:text-slate-700"
                      >
                        <X size={17} />
                      </button>
                    </div>

                    <iframe
                      title="Website content preview"
                      sandbox=""
                      srcDoc={`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font-family:Arial,sans-serif;color:#1e293b;padding:28px;line-height:1.6}img{max-width:100%;height:auto}h1,h2,h3{line-height:1.25}a{color:#005F99}</style></head><body>${form.contentHtml}</body></html>`}
                      className="h-[500px] w-full bg-white"
                    />
                    <p className="border-t border-slate-100 px-5 py-2 text-xs text-slate-400">
                      This is an in-app content preview, not a live storefront preview.
                    </p>
                  </section>
                )}
              </div>

              {/* Settings sidebar */}
              <div className="space-y-5">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="mb-4 font-semibold text-slate-900">
                    Page Settings
                  </h2>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Status
                      </label>
                      <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">
                        {selectedPage?.status || "Draft"}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        New pages are created as Draft.
                      </p>
                    </div>

                    {selectedPage && (
                      <div className="space-y-2 border-t border-slate-100 pt-3">
                        {selectedPage.status !== "published" && (
                          <button
                            onClick={() => changeStatus("published")}
                            disabled={saving}
                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#a80d26] disabled:opacity-50"
                          >
                            <Send size={15} />
                            Mark as Published
                          </button>
                        )}

                        {selectedPage.status === "published" && (
                          <button
                            onClick={() => changeStatus("draft")}
                            disabled={saving}
                            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            Move to Draft
                          </button>
                        )}

                        {selectedPage.status !== "archived" && (
                          <button
                            onClick={() => changeStatus("archived")}
                            disabled={saving}
                            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                          >
                            <Archive size={15} />
                            Archive Page
                          </button>
                        )}

                        {(selectedPage.status === "draft" ||
                          selectedPage.status === "archived") && (
                          <button
                            onClick={deletePage}
                            disabled={saving}
                            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                            Delete Page
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-2">
                    <Search size={17} className="text-[#005F99]" />
                    <h2 className="font-semibold text-slate-900">
                      SEO Settings
                    </h2>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        SEO Title
                      </label>
                      <input
                        value={form.seoTitle}
                        disabled={!editing}
                        onChange={(e) => updateForm("seoTitle", e.target.value)}
                        placeholder="Search engine title"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#005F99] disabled:bg-slate-50"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Meta Description
                      </label>
                      <textarea
                        value={form.seoDescription}
                        disabled={!editing}
                        onChange={(e) =>
                          updateForm("seoDescription", e.target.value)
                        }
                        rows={4}
                        placeholder="Describe this page for search engines..."
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#005F99] disabled:bg-slate-50"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Keywords
                      </label>
                      <textarea
                        value={form.seoKeywords}
                        disabled={!editing}
                        onChange={(e) =>
                          updateForm("seoKeywords", e.target.value)
                        }
                        rows={2}
                        placeholder="keyword 1, keyword 2"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#005F99] disabled:bg-slate-50"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-2">
                    <ImageIcon size={17} className="text-[#005F99]" />
                    <h2 className="font-semibold text-slate-900">
                      Featured Image
                    </h2>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Image URL
                      </label>
                      <input
                        value={form.featuredImageUrl}
                        disabled={!editing}
                        onChange={(e) =>
                          updateForm("featuredImageUrl", e.target.value)
                        }
                        placeholder="https://..."
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#005F99] disabled:bg-slate-50"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Media Asset ID (optional)
                      </label>
                      <input
                        value={form.featuredImageId}
                        disabled={!editing}
                        onChange={(e) =>
                          updateForm("featuredImageId", e.target.value)
                        }
                        placeholder="Media library asset UUID"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#005F99] disabled:bg-slate-50"
                      />
                    </div>

                    {form.featuredImageUrl && (
                      <img
                        src={form.featuredImageUrl}
                        alt="Featured image preview"
                        className="max-h-40 w-full rounded-lg border border-slate-200 object-cover"
                      />
                    )}

                    <p className="text-xs text-slate-400">
                      Enter an image URL or a valid image asset ID from the tenant media library.
                    </p>
                  </div>
                </section>

                {selectedPage && (
                  <section className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-500 shadow-sm">
                    <p>
                      <strong className="text-slate-700">Created:</strong>{" "}
                      {new Date(selectedPage.created_at).toLocaleString()}
                    </p>
                    <p className="mt-2">
                      <strong className="text-slate-700">Last Updated:</strong>{" "}
                      {new Date(selectedPage.updated_at).toLocaleString()}
                    </p>
                    {selectedPage.published_at && (
                      <p className="mt-2">
                        <strong className="text-slate-700">Published:</strong>{" "}
                        {new Date(selectedPage.published_at).toLocaleString()}
                      </p>
                    )}
                  </section>
                )}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                onClick={closeEditor}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={savePage}
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#a80d26] disabled:opacity-60"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Draft"}
              </button>
            </div>
          </div>
        )}

        {/* Pages list */}
        {!editing && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Website Pages
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Manage your website content pages.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search pages..."
                    className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#005F99] sm:w-56"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#005F99]"
                >
                  <option value="all">All Statuses</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>

                <button
                  onClick={() => void loadPages()}
                  disabled={loading}
                  title="Refresh pages"
                  className="flex items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={loading ? "animate-spin" : ""}
                  />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-slate-500">
                <RefreshCw size={17} className="animate-spin" />
                Loading website pages...
              </div>
            ) : pages.length === 0 ? (
              <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
                <div className="mb-4 rounded-2xl bg-slate-100 p-4">
                  <FileText size={30} className="text-slate-400" />
                </div>
                <h3 className="font-semibold text-slate-800">
                  {search || statusFilter !== "all"
                    ? "No matching pages found"
                    : "No website pages yet"}
                </h3>
                <p className="mt-2 max-w-md text-sm text-slate-500">
                  {search || statusFilter !== "all"
                    ? "Try changing your search or status filter."
                    : "Start creating website pages and manage their content, SEO and publishing status here."}
                </p>
                {!search && statusFilter === "all" && (
                  <button
                    onClick={openNewPage}
                    className="mt-5 flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a80d26]"
                  >
                    <Plus size={16} />
                    Create First Page
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Page</th>
                        <th className="px-5 py-3 font-semibold">URL Slug</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold">Last Updated</th>
                        <th className="px-5 py-3 text-right font-semibold">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pages.map((page) => (
                        <tr
                          key={page.id}
                          className="transition hover:bg-slate-50"
                        >
                          <td className="px-5 py-4">
                            <div className="font-semibold text-slate-800">
                              {page.title}
                            </div>
                            <div className="mt-1 max-w-xs truncate text-xs text-slate-400">
                              {page.excerpt || "No description"}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-slate-500">
                            /{page.slug}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle[page.status]}`}
                            >
                              {page.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-500">
                            {new Date(page.updated_at).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => void openPage(page)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#005F99] hover:text-[#005F99]"
                            >
                              <Pencil size={14} />
                              {page.status === "published" ? "View" : "Edit"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-slate-100 md:hidden">
                  {pages.map((page) => (
                    <div key={page.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-slate-800">
                            {page.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            /{page.slug}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle[page.status]}`}
                        >
                          {page.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {page.excerpt || "No description"}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">
                          Updated {new Date(page.updated_at).toLocaleDateString()}
                        </span>
                        <button
                          onClick={() => void openPage(page)}
                          className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                        >
                          <Pencil size={13} />
                          {page.status === "published" ? "View" : "Edit"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-500">
              <span>
                Showing {pages.length} page{pages.length === 1 ? "" : "s"}
              </span>
              <span>Fortuna Connect Hub</span>
            </div>
          </section>
        )}

        {/* Storefront integration note */}
        <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
          <Globe size={18} className="mt-0.5 shrink-0 text-[#005F99]" />
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Website integration
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Content is currently managed and stored in Connect Hub. Connecting
              these records to the existing static website, including live
              storefront publishing and content synchronization, is a separate
              integration step and is not yet active.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
