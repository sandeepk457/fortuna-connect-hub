
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  Image as ImageIcon,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  X,
  Check,
  Loader2,
  Megaphone,
  CalendarDays,
  Layers,
  Globe,
  AlertCircle,
  Monitor,
  Smartphone,
  ExternalLink,
  ImagePlus,
} from "lucide-react";

const API = "/api/backend";
const PAGE_SIZE = 20;

type BannerStatus =
  | "draft"
  | "scheduled"
  | "published"
  | "unpublished"
  | "archived";

type BannerPlacement =
  | "home_hero"
  | "home_carousel"
  | "promotional_strip";

type Banner = {
  id: string;
  title: string;
  description: string | null;
  desktopMediaId: string | null;
  mobileMediaId: string | null;
  desktopImageUrl: string | null;
  mobileImageUrl: string | null;
  altText: string | null;
  placement: BannerPlacement;
  targetUrl: string | null;
  ctaLabel: string | null;
  sortOrder: number;
  startAt: string | null;
  endAt: string | null;
  status: BannerStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type MediaAsset = {
  id: string;
  secure_url: string;
  original_filename: string | null;
  alt_text: string | null;
  width: number | null;
  height: number | null;
};

type BannerForm = {
  title: string;
  description: string;
  desktopMediaId: string;
  mobileMediaId: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  altText: string;
  placement: BannerPlacement;
  targetUrl: string;
  ctaLabel: string;
  sortOrder: string;
  startAt: string;
  endAt: string;
};

type ApiEnvelope<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
};

const EMPTY_FORM: BannerForm = {
  title: "",
  description: "",
  desktopMediaId: "",
  mobileMediaId: "",
  desktopImageUrl: "",
  mobileImageUrl: "",
  altText: "",
  placement: "home_hero",
  targetUrl: "",
  ctaLabel: "",
  sortOrder: "0",
  startAt: "",
  endAt: "",
};

const PLACEMENTS: {
  value: BannerPlacement;
  label: string;
  description: string;
}[] = [
  {
    value: "home_hero",
    label: "Home Hero",
    description: "Main homepage hero banner",
  },
  {
    value: "home_carousel",
    label: "Home Carousel",
    description: "Multiple homepage carousel slides",
  },
  {
    value: "promotional_strip",
    label: "Promotional Strip",
    description: "Promotional announcement strip",
  },
];

function unwrap<T>(json: unknown): T {
  if (
    json &&
    typeof json === "object" &&
    "data" in json &&
    (json as ApiEnvelope<T>).data !== undefined
  ) {
    return (json as ApiEnvelope<T>).data as T;
  }

  return json as T;
}

function getMessage(data: unknown, fallback: string) {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }

  return fallback;
}

async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<{ data: T; json: unknown }> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      ...(init?.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(init?.headers ?? {}),
    },
  });

  const text = await response.text();

  let json: unknown = {};

  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { message: text || "Invalid server response" };
  }

  if (!response.ok) {
    throw new Error(
      getMessage(json, `Request failed (${response.status})`)
    );
  }

  return {
    data: unwrap<T>(json),
    json,
  };
}

function valueOf(
  item: Record<string, unknown>,
  camel: string,
  snake: string
) {
  return item[camel] ?? item[snake];
}

function normalizeBanner(value: unknown): Banner | null {
  if (!value || typeof value !== "object") return null;

  const item = value as Record<string, unknown>;

  if (typeof item.id !== "string") return null;

  return {
    id: item.id,
    title: String(item.title ?? ""),
    description:
      (valueOf(item, "description", "description") as string | null) ?? null,
    desktopMediaId:
      (valueOf(item, "desktopMediaId", "desktop_media_id") as string | null) ??
      null,
    mobileMediaId:
      (valueOf(item, "mobileMediaId", "mobile_media_id") as string | null) ??
      null,
    desktopImageUrl:
      (valueOf(item, "desktopImageUrl", "desktop_image_url") as string | null) ??
      null,
    mobileImageUrl:
      (valueOf(item, "mobileImageUrl", "mobile_image_url") as string | null) ??
      null,
    altText:
      (valueOf(item, "altText", "alt_text") as string | null) ?? null,
    placement: String(item.placement ?? "home_hero") as BannerPlacement,
    targetUrl:
      (valueOf(item, "targetUrl", "target_url") as string | null) ?? null,
    ctaLabel:
      (valueOf(item, "ctaLabel", "cta_label") as string | null) ?? null,
    sortOrder: Number(valueOf(item, "sortOrder", "sort_order") ?? 0),
    startAt:
      (valueOf(item, "startAt", "start_at") as string | null) ?? null,
    endAt:
      (valueOf(item, "endAt", "end_at") as string | null) ?? null,
    status: String(item.status ?? "draft") as BannerStatus,
    publishedAt:
      (valueOf(item, "publishedAt", "published_at") as string | null) ?? null,
    createdAt: String(valueOf(item, "createdAt", "created_at") ?? ""),
    updatedAt: String(valueOf(item, "updatedAt", "updated_at") ?? ""),
  };
}

function normalizeMedia(value: unknown): MediaAsset | null {
  if (!value || typeof value !== "object") return null;

  const item = value as Record<string, unknown>;
  const url = item.secure_url ?? item.secureUrl;

  if (typeof item.id !== "string" || typeof url !== "string") return null;

  return {
    id: item.id,
    secure_url: url,
    original_filename:
      (item.original_filename as string | null) ??
      (item.originalFilename as string | null) ??
      null,
    alt_text:
      (item.alt_text as string | null) ??
      (item.altText as string | null) ??
      null,
    width: typeof item.width === "number" ? item.width : null,
    height: typeof item.height === "number" ? item.height : null,
  };
}

function getRecords(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;

  if (data && typeof data === "object") {
    const item = data as Record<string, unknown>;

    for (const key of ["items", "assets", "rows", "results", "media"]) {
      if (Array.isArray(item[key])) return item[key] as unknown[];
    }
  }

  return [];
}

function toDateInput(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
}

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function placementLabel(value: string) {
  return PLACEMENTS.find((item) => item.value === value)?.label ?? value;
}

function statusClasses(status: BannerStatus) {
  switch (status) {
    case "published":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "scheduled":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "archived":
      return "bg-slate-100 text-slate-600 border-slate-200";
    case "unpublished":
      return "bg-orange-50 text-orange-700 border-orange-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
}

function newFormFromBanner(banner: Banner): BannerForm {
  return {
    title: banner.title,
    description: banner.description ?? "",
    desktopMediaId: banner.desktopMediaId ?? "",
    mobileMediaId: banner.mobileMediaId ?? "",
    desktopImageUrl: banner.desktopImageUrl ?? "",
    mobileImageUrl: banner.mobileImageUrl ?? "",
    altText: banner.altText ?? "",
    placement: banner.placement,
    targetUrl: banner.targetUrl ?? "",
    ctaLabel: banner.ctaLabel ?? "",
    sortOrder: String(banner.sortOrder),
    startAt: toDateInput(banner.startAt),
    endAt: toDateInput(banner.endAt),
  };
}

export default function BannerStudioPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);

  const [loading, setLoading] = useState(true);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [placementFilter, setPlacementFilter] = useState("all");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [form, setForm] = useState<BannerForm>(EMPTY_FORM);

  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [mediaSearch, setMediaSearch] = useState("");

  const [previewBanner, setPreviewBanner] = useState<Banner | null>(null);

  const loadBanners = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: "1",
        limit: String(PAGE_SIZE),
      });

      const result = await apiRequest<unknown>(
        `/banners?${params.toString()}`
      );

      const records = getRecords(result.data);

      setBanners(
        records
          .map(normalizeBanner)
          .filter((item): item is Banner => item !== null)
      );
    } catch (err) {
      setBanners([]);
      setError(
        err instanceof Error ? err.message : "Unable to load banners."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMedia = useCallback(async () => {
    setMediaLoading(true);

    try {
      const params = new URLSearchParams({
        page: "1",
        limit: "100",
      });

      const result = await apiRequest<unknown>(
        `/media?${params.toString()}`
      );

      setMedia(
        getRecords(result.data)
          .map(normalizeMedia)
          .filter((item): item is MediaAsset => item !== null)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Media Library."
      );
    } finally {
      setMediaLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBanners();
  }, [loadBanners]);

  const filteredBanners = useMemo(() => {
    const query = search.trim().toLowerCase();

    return banners.filter((banner) => {
      const matchesSearch =
        !query ||
        banner.title.toLowerCase().includes(query) ||
        (banner.description ?? "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || banner.status === statusFilter;

      const matchesPlacement =
        placementFilter === "all" || banner.placement === placementFilter;

      return matchesSearch && matchesStatus && matchesPlacement;
    });
  }, [banners, search, statusFilter, placementFilter]);

  const stats = useMemo(
    () => ({
      total: banners.length,
      drafts: banners.filter((item) => item.status === "draft").length,
      published: banners.filter((item) => item.status === "published").length,
      scheduled: banners.filter((item) => item.status === "scheduled").length,
    }),
    [banners]
  );

  function updateForm<K extends keyof BannerForm>(
    key: K,
    value: BannerForm[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreate() {
    setEditingBanner(null);
    setForm(EMPTY_FORM);
    setError("");
    setSuccess("");
    setEditorOpen(true);
  }

  function openEdit(banner: Banner) {
    if (banner.status === "published") {
      setError(
        "Published banners cannot be edited. Unpublish the banner through Publishing Center first."
      );
      return;
    }

    setEditingBanner(banner);
    setForm(newFormFromBanner(banner));
    setError("");
    setSuccess("");
    setEditorOpen(true);
  }

  async function openMediaPicker(target: "desktop" | "mobile") {
    setMediaTarget(target);
    setMediaSearch("");
    setMediaPickerOpen(true);

    if (media.length === 0) {
      await loadMedia();
    }
  }

  function selectMedia(asset: MediaAsset) {
    if (mediaTarget === "desktop") {
      setForm((current) => ({
        ...current,
        desktopMediaId: asset.id,
        desktopImageUrl: asset.secure_url,
        altText: current.altText || asset.alt_text || "",
      }));
    } else {
      setForm((current) => ({
        ...current,
        mobileMediaId: asset.id,
        mobileImageUrl: asset.secure_url,
      }));
    }

    setMediaPickerOpen(false);
  }

  async function saveBanner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim()) {
      setError("Please enter a banner title.");
      return;
    }

    if (!form.desktopImageUrl.trim()) {
      setError("Please select a desktop banner image from Media Library.");
      return;
    }

    if (
      form.startAt &&
      form.endAt &&
      new Date(form.endAt) <= new Date(form.startAt)
    ) {
      setError("End date must be later than start date.");
      return;
    }

    const sortOrder = Number(form.sortOrder);

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      setError("Sort order must be a non-negative whole number.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      desktopMediaId: form.desktopMediaId || null,
      mobileMediaId: form.mobileMediaId || null,
      desktopImageUrl: form.desktopImageUrl.trim(),
      mobileImageUrl: form.mobileImageUrl.trim() || null,
      altText: form.altText.trim() || null,
      placement: form.placement,
      targetUrl: form.targetUrl.trim() || null,
      ctaLabel: form.ctaLabel.trim() || null,
      sortOrder,
      startAt: form.startAt
        ? new Date(form.startAt).toISOString()
        : null,
      endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
    };

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest<unknown>(
        editingBanner
          ? `/banners/${encodeURIComponent(editingBanner.id)}`
          : "/banners",
        {
          method: editingBanner ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        }
      );

      setSuccess(
        getMessage(
          result.json,
          editingBanner
            ? "Banner updated successfully."
            : "Banner draft created successfully."
        )
      );

      setEditorOpen(false);
      setEditingBanner(null);
      setForm(EMPTY_FORM);

      await loadBanners();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save banner."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteBanner(banner: Banner) {
    if (banner.status === "published") {
      setError("Published banners cannot be deleted from Banner Studio.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${banner.title}"? This will remove the banner record. Media Library assets will not be deleted.`
    );

    if (!confirmed) return;

    setDeletingId(banner.id);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest<unknown>(
        `/banners/${encodeURIComponent(banner.id)}`,
        { method: "DELETE" }
      );

      setSuccess(
        getMessage(result.json, "Banner deleted successfully.")
      );

      await loadBanners();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete banner."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const visibleMedia = media.filter((asset) => {
    const query = mediaSearch.trim().toLowerCase();

    return (
      !query ||
      (asset.original_filename ?? "").toLowerCase().includes(query) ||
      (asset.alt_text ?? "").toLowerCase().includes(query)
    );
  });

  const desktopPreview =
    form.desktopImageUrl || form.mobileImageUrl;

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-4 md:p-7 text-slate-700">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold tracking-wide text-[#C8102E]">
            <Globe size={17} />
            <span>FORTUNA CONNECT HUB</span>
            <span className="text-slate-400">›</span>
            <span>CONTENT MANAGEMENT</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#43252D]">
            Banner Studio
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Create and manage website banners, campaign artwork,
            placements and display schedules.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadBanners()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#005F99] shadow-sm transition hover:bg-blue-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#C8102E] to-[#005F99] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-105"
          >
            <Plus size={17} />
            Create Banner
          </button>
        </div>
      </div>

      {/* Backend Connection */}
      <div className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center">
        <div className="absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b from-[#C8102E] to-[#005F99]" />

        <div className="flex items-center gap-4 pl-2">
          <div className="rounded-xl bg-blue-50 p-3 text-[#005F99]">
            <Globe size={26} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-[#43252D]">
              Banner Management Backend
            </h2>
            <p className="mt-1 text-sm text-[#80505A]">
              Banner records and Media Library assets are loaded directly
              from backend APIs.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 md:self-center">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          API Connected
        </span>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <Check size={17} />
          <span className="flex-1">{success}</span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#C8102E] bg-gradient-to-br from-[#C8102E] to-[#8F1028] p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg">
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-white/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white/80">
                Total Banners
              </p>
              <h3 className="mt-3 text-3xl font-bold">
                {loading ? "—" : stats.total}
              </h3>
              <p className="mt-2 text-xs text-white/75">
                Banner records in this tenant
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/15 p-3">
              <Layers size={25} />
            </div>
          </div>
          <div className="relative mt-5 border-t border-white/20 pt-3 text-xs font-semibold text-white/75">
            FORTUNA ANALYTICS
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#005F99] bg-gradient-to-br from-[#005F99] to-[#073B63] p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg">
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-white/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white/80">
                Published Items
              </p>
              <h3 className="mt-3 text-3xl font-bold">
                {loading ? "—" : stats.published}
              </h3>
              <p className="mt-2 text-xs text-white/75">
                Currently published banners
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/15 p-3">
              <Globe size={25} />
            </div>
          </div>
          <div className="relative mt-5 border-t border-white/20 pt-3 text-xs font-semibold text-white/75">
            FORTUNA ANALYTICS
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#A52A45] bg-gradient-to-br from-[#A52A45] to-[#672033] p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg">
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-white/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white/80">
                Draft Banners
              </p>
              <h3 className="mt-3 text-3xl font-bold">
                {loading ? "—" : stats.drafts}
              </h3>
              <p className="mt-2 text-xs text-white/75">
                Awaiting publishing workflow
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/15 p-3">
              <Megaphone size={25} />
            </div>
          </div>
          <div className="relative mt-5 border-t border-white/20 pt-3 text-xs font-semibold text-white/75">
            FORTUNA ANALYTICS
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#087F9D] bg-gradient-to-br from-[#07869C] to-[#005F99] p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg">
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-white/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white/80">
                Scheduled
              </p>
              <h3 className="mt-3 text-3xl font-bold">
                {loading ? "—" : stats.scheduled}
              </h3>
              <p className="mt-2 text-xs text-white/75">
                Upcoming banner schedules
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/15 p-3">
              <CalendarDays size={25} />
            </div>
          </div>
          <div className="relative mt-5 border-t border-white/20 pt-3 text-xs font-semibold text-white/75">
            FORTUNA ANALYTICS
          </div>
        </div>
      </div>

      {/* Banner Management */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-5 md:px-6">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-[#4A1F2A]">
                <span className="h-6 w-1 rounded-full bg-[#C8102E]" />
                Banner Management
              </h2>
              <p className="mt-1 text-sm text-[#80505A]">
                Create, review and manage your website banner content.
              </p>
            </div>

            <span className="text-sm font-medium text-[#80505A]">
              {filteredBanners.length} banner(s) displayed
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 p-4 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-sm">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search banner title..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#005F99] focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#005F99]"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
            <option value="unpublished">Unpublished</option>
            <option value="archived">Archived</option>
          </select>

          <select
            value={placementFilter}
            onChange={(event) => setPlacementFilter(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#005F99]"
          >
            <option value="all">All Placements</option>
            {PLACEMENTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setPlacementFilter("all");
            }}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Clear Filters
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center">
            <Loader2
              size={32}
              className="animate-spin text-[#C8102E]"
            />
            <p className="mt-3 text-sm text-slate-500">
              Loading banners from backend...
            </p>
          </div>
        ) : filteredBanners.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
              <ImageIcon size={34} />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-800">
              {search || statusFilter !== "all" || placementFilter !== "all"
                ? "No matching banners found"
                : "No banners created yet"}
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {search || statusFilter !== "all" || placementFilter !== "all"
                ? "Try changing your search or filters."
                : "Create your first banner and select artwork from the Media Library."}
            </p>
            {!search &&
              statusFilter === "all" &&
              placementFilter === "all" && (
                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a90d26]"
                >
                  <Plus size={16} />
                  Create First Banner
                </button>
              )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-[#F1F4F7] text-xs uppercase tracking-wide text-[#68434C]">
                <tr>
                  <th className="px-5 py-4 font-bold">Banner</th>
                  <th className="px-5 py-4 font-bold">Placement</th>
                  <th className="px-5 py-4 font-bold">Schedule</th>
                  <th className="px-5 py-4 font-bold">Status</th>
                  <th className="px-5 py-4 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBanners.map((banner) => (
                  <tr
                    key={banner.id}
                    className="transition hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          {banner.desktopImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={banner.desktopImageUrl}
                              alt={banner.altText || banner.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-slate-400">
                              <ImageIcon size={20} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-xs truncate text-sm font-bold text-[#4A1F2A]">
                            {banner.title}
                          </p>
                          <p className="mt-1 max-w-xs truncate text-xs text-[#80505A]">
                            {banner.description || "No description"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#005F99]">
                        {placementLabel(banner.placement)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-xs font-medium text-[#68434C]">
                        Start: {formatDate(banner.startAt)}
                      </p>
                      <p className="mt-1 text-xs text-[#80505A]">
                        End: {formatDate(banner.endAt)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusClasses(
                          banner.status
                        )}`}
                      >
                        {banner.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
  <div className="flex items-center justify-end gap-1">
    {/* Preview */}
    <button
      type="button"
      onClick={() => setPreviewBanner(banner)}
      title="Preview banner"
      className="rounded-lg p-2 transition-colors hover:bg-blue-50"
    >
      <Eye size={17} color="#005F99" strokeWidth={2} />
    </button>

    {/* Edit */}
    <button
      type="button"
      onClick={() => openEdit(banner)}
      disabled={banner.status === "published"}
      title="Edit banner"
      className="rounded-lg p-2 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-30"
    >
      <Pencil size={17} color="#16804A" strokeWidth={2} />
    </button>

    {/* Delete */}
    <button
      type="button"
      onClick={() => void deleteBanner(banner)}
      disabled={
        banner.status === "published" ||
        deletingId === banner.id
      }
      title="Delete banner"
      className="rounded-lg p-2 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
    >
      {deletingId === banner.id ? (
        <Loader2
          size={17}
          className="animate-spin"
          color="#C8102E"
        />
      ) : (
        <Trash2 size={17} color="#C8102E" strokeWidth={2} />
      )}
    </button>
  </div>
</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-[#80505A]">
          Showing {filteredBanners.length} of {banners.length} banners loaded.
        </div>
      </section>

      {/* Create / Edit Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 py-6 md:p-6">
          <div className="my-auto w-full max-w-6xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 md:px-6">
              <div>
                <h2 className="text-xl font-bold text-[#4A1F2A]">
                  {editingBanner ? "Edit Banner" : "Create New Banner"}
                </h2>
                <p className="mt-1 text-sm text-[#80505A]">
                  Configure banner content, artwork and display settings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveBanner}>
              <div className="grid grid-cols-1 gap-6 p-5 md:p-6 xl:grid-cols-[1.35fr_0.85fr]">
                <div className="space-y-5">
                  {/* Basic Details */}
                  <section className="rounded-xl border border-slate-200 p-4">
                    <h3 className="mb-4 text-sm font-bold text-[#43252D]">
                      01. Banner Information
                    </h3>

                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Banner Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      maxLength={200}
                      value={form.title}
                      onChange={(event) =>
                        updateForm("title", event.target.value)
                      }
                      placeholder="e.g. Summer Refresh Hero"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99] focus:ring-2 focus:ring-blue-100"
                    />

                    <label className="mb-1.5 mt-4 block text-sm font-semibold text-slate-700">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={form.description}
                      onChange={(event) =>
                        updateForm("description", event.target.value)
                      }
                      placeholder="Enter a short banner description..."
                      className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99] focus:ring-2 focus:ring-blue-100"
                    />

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                          Placement
                        </label>
                        <select
                          value={form.placement}
                          onChange={(event) =>
                            updateForm(
                              "placement",
                              event.target.value as BannerPlacement
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#005F99]"
                        >
                          {PLACEMENTS.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1.5 text-xs text-[#80505A]">
                          {
                            PLACEMENTS.find(
                              (item) => item.value === form.placement
                            )?.description
                          }
                        </p>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                          Sort Order
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={form.sortOrder}
                          onChange={(event) =>
                            updateForm("sortOrder", event.target.value)
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99]"
                        />
                        <p className="mt-1.5 text-xs text-[#80505A]">
                          Lower numbers appear first.
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Media Selection */}
                  <section className="rounded-xl border border-slate-200 p-4">
                    <h3 className="mb-1 text-sm font-bold text-[#43252D]">
                      02. Banner Artwork
                    </h3>
                    <p className="mb-4 text-xs text-[#80505A]">
                      Select existing images from Media Library. This page
                      does not upload or delete media assets.
                    </p>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                          <Monitor size={16} className="text-[#005F99]" />
                          Desktop Image *
                        </div>

                        <button
                          type="button"
                          onClick={() => void openMediaPicker("desktop")}
                          className="flex min-h-36 w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-[#005F99] hover:bg-blue-50"
                        >
                          {form.desktopImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={form.desktopImageUrl}
                              alt={form.altText || "Desktop banner"}
                              className="h-36 w-full object-cover"
                            />
                          ) : (
                            <>
                              <ImagePlus size={26} className="text-slate-400" />
                              <span className="mt-2 text-xs font-semibold text-[#005F99]">
                                Select Desktop Image
                              </span>
                            </>
                          )}
                        </button>

                        {form.desktopImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              updateForm("desktopMediaId", "");
                              updateForm("desktopImageUrl", "");
                            }}
                            className="mt-2 text-xs font-semibold text-red-600 hover:underline"
                          >
                            Remove selection
                          </button>
                        )}
                      </div>

                      <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                          <Smartphone size={16} className="text-[#005F99]" />
                          Mobile Image
                        </div>

                        <button
                          type="button"
                          onClick={() => void openMediaPicker("mobile")}
                          className="flex min-h-36 w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-[#005F99] hover:bg-blue-50"
                        >
                          {form.mobileImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={form.mobileImageUrl}
                              alt="Mobile banner"
                              className="h-36 w-full object-cover"
                            />
                          ) : (
                            <>
                              <ImagePlus size={26} className="text-slate-400" />
                              <span className="mt-2 text-xs font-semibold text-[#005F99]">
                                Select Mobile Image
                              </span>
                              <span className="mt-1 text-[11px] text-slate-400">
                                Optional
                              </span>
                            </>
                          )}
                        </button>

                        {form.mobileImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              updateForm("mobileMediaId", "");
                              updateForm("mobileImageUrl", "");
                            }}
                            className="mt-2 text-xs font-semibold text-red-600 hover:underline"
                          >
                            Remove selection
                          </button>
                        )}
                      </div>
                    </div>

                    <label className="mb-1.5 mt-4 block text-sm font-semibold text-slate-700">
                      Alternative Text
                    </label>
                    <input
                      maxLength={500}
                      value={form.altText}
                      onChange={(event) =>
                        updateForm("altText", event.target.value)
                      }
                      placeholder="Describe the banner image for accessibility..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99]"
                    />
                  </section>

                  {/* CTA */}
                  <section className="rounded-xl border border-slate-200 p-4">
                    <h3 className="mb-4 text-sm font-bold text-[#43252D]">
                      03. Call To Action
                    </h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                          CTA Label
                        </label>
                        <input
                          maxLength={100}
                          value={form.ctaLabel}
                          onChange={(event) =>
                            updateForm("ctaLabel", event.target.value)
                          }
                          placeholder="Shop Now"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99]"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                          Target URL
                        </label>
                        <input
                          type="url"
                          value={form.targetUrl}
                          onChange={(event) =>
                            updateForm("targetUrl", event.target.value)
                          }
                          placeholder="https://example.com/offers"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99]"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Schedule */}
                  <section className="rounded-xl border border-slate-200 p-4">
                    <h3 className="mb-1 text-sm font-bold text-[#43252D]">
                      04. Display Schedule
                    </h3>
                    <p className="mb-4 text-xs text-[#80505A]">
                      Set the intended display period for this banner.
                    </p>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                          Start Date & Time
                        </label>
                        <input
                          type="datetime-local"
                          value={form.startAt}
                          onChange={(event) =>
                            updateForm("startAt", event.target.value)
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99]"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                          End Date & Time
                        </label>
                        <input
                          type="datetime-local"
                          min={form.startAt || undefined}
                          value={form.endAt}
                          onChange={(event) =>
                            updateForm("endAt", event.target.value)
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#005F99]"
                        />
                      </div>
                    </div>
                  </section>
                </div>

                {/* Live Preview */}
                <aside className="space-y-4">
                  <div className="sticky top-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#43252D]">
                        Live Preview
                      </h3>
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#005F99]">
                        EDITOR PREVIEW
                      </span>
                    </div>

                    <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                      {desktopPreview ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={desktopPreview}
                            alt={form.altText || "Banner preview"}
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/20 to-transparent" />
                          <div className="relative z-10 w-full p-5 text-white">
                            <p className="text-xs font-bold uppercase tracking-wider text-white/80">
                              {placementLabel(form.placement)}
                            </p>
                            <h3 className="mt-2 max-w-[85%] text-xl font-bold">
                              {form.title || "Your Banner Title"}
                            </h3>
                            {form.description && (
                              <p className="mt-2 max-w-[85%] text-xs text-white/85">
                                {form.description}
                              </p>
                            )}
                            {form.ctaLabel && (
                              <span className="mt-4 inline-flex rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white">
                                {form.ctaLabel}
                              </span>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="text-center text-slate-400">
                          <ImageIcon size={32} className="mx-auto" />
                          <p className="mt-2 text-xs">
                            Select an image to preview
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
                      <p className="text-xs font-bold text-slate-700">
                        Banner Configuration
                      </p>
                      <div className="mt-3 space-y-2 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Placement</span>
                          <span className="font-semibold text-slate-700">
                            {placementLabel(form.placement)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Sort Order</span>
                          <span className="font-semibold text-slate-700">
                            {form.sortOrder || "0"}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Mobile Image</span>
                          <span className="font-semibold text-slate-700">
                            {form.mobileImageUrl ? "Selected" : "Not selected"}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Initial Status</span>
                          <span className="font-bold text-amber-700">
                            Draft
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-[#005F99]">
                      Saving creates or updates a banner record. Publishing
                      and storefront visibility are controlled separately
                      through the Publishing Center workflow.
                    </div>
                  </div>
                </aside>
              </div>

              <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center md:px-6">
                <p className="text-xs text-[#80505A]">
                  {editingBanner
                    ? "Changes will be saved to the existing banner."
                    : "New banners are created as drafts."}
                </p>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#a90d26] disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Check size={16} />
                    )}
                    {saving
                      ? "Saving..."
                      : editingBanner
                        ? "Save Changes"
                        : "Save Draft"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Media Library Picker */}
      {mediaPickerOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/65 p-3 md:p-6">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#43252D]">
                  Select from Media Library
                </h2>
                <p className="mt-1 text-xs text-[#80505A]">
                  Selecting image for{" "}
                  <strong className="text-[#005F99]">
                    {mediaTarget === "desktop" ? "Desktop Banner" : "Mobile Banner"}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMediaPickerOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="border-b border-slate-100 p-4">
              <div className="relative max-w-md">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={mediaSearch}
                  onChange={(event) => setMediaSearch(event.target.value)}
                  placeholder="Search media assets..."
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#005F99]"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {mediaLoading ? (
                <div className="flex min-h-48 items-center justify-center">
                  <Loader2
                    size={30}
                    className="animate-spin text-[#C8102E]"
                  />
                </div>
              ) : visibleMedia.length === 0 ? (
                <div className="py-16 text-center">
                  <ImageIcon
                    size={32}
                    className="mx-auto text-slate-300"
                  />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    No media assets found
                  </p>
                  <p className="mt-1 text-xs text-[#80505A]">
                    Upload images through the Media Library first.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {visibleMedia.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => selectMedia(asset)}
                      className="group overflow-hidden rounded-xl border border-slate-200 text-left transition hover:border-[#005F99] hover:shadow-md"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={asset.secure_url}
                          alt={asset.alt_text || asset.original_filename || "Media"}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                      </div>
                      <div className="p-2.5">
                        <p className="truncate text-xs font-semibold text-slate-700">
                          {asset.original_filename || "Untitled image"}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {asset.width && asset.height
                            ? `${asset.width} × ${asset.height}`
                            : "Image asset"}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
              <span className="text-xs text-[#80505A]">
                {media.length} media asset(s) loaded
              </span>
              <button
                type="button"
                onClick={() => void loadMedia()}
                disabled={mediaLoading}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#005F99] hover:bg-blue-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={mediaLoading ? "animate-spin" : ""}
                />
                Refresh Library
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing Banner Preview */}
      {previewBanner && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4"
          onClick={() => setPreviewBanner(null)}
        >
          <div
            className="w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="font-bold text-[#43252D]">
                  {previewBanner.title}
                </h2>
                <p className="mt-1 text-xs text-[#80505A]">
                  {placementLabel(previewBanner.placement)} ·{" "}
                  {previewBanner.status}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {previewBanner.targetUrl && (
                  <a
                    href={previewBanner.targetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    title="Open target URL"
                  >
                    <ExternalLink size={18} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewBanner(null)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="bg-slate-100 p-4 md:p-7">
              <div className="relative mx-auto flex aspect-[16/7] max-h-[65vh] items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm">
                {previewBanner.desktopImageUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewBanner.desktopImageUrl}
                      alt={previewBanner.altText || previewBanner.title}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/20 to-transparent" />
                    <div className="relative z-10 w-full p-6 text-white md:p-10">
                      <h3 className="max-w-2xl text-2xl font-bold md:text-4xl">
                        {previewBanner.title}
                      </h3>
                      {previewBanner.description && (
                        <p className="mt-3 max-w-xl text-sm text-white/90 md:text-base">
                          {previewBanner.description}
                        </p>
                      )}
                      {previewBanner.ctaLabel && (
                        <span className="mt-5 inline-flex rounded-lg bg-[#C8102E] px-5 py-3 text-sm font-bold text-white">
                          {previewBanner.ctaLabel}
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <ImageIcon size={40} className="text-slate-300" />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 p-5 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#80505A]">Start</p>
                <p className="mt-1 font-semibold text-slate-700">
                  {formatDate(previewBanner.startAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#80505A]">End</p>
                <p className="mt-1 font-semibold text-slate-700">
                  {formatDate(previewBanner.endAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#80505A]">Sort Order</p>
                <p className="mt-1 font-semibold text-slate-700">
                  {previewBanner.sortOrder}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
