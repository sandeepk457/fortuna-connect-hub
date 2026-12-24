
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  Image as ImageIcon,
  Upload,
  Search,
  RefreshCw,
  Trash2,
  Pencil,
  X,
  Check,
  Loader2,
  Images,
  FileImage,
  HardDrive,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
} from "lucide-react";

const API = "/api/backend";
const PAGE_SIZE = 24;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

type MediaAsset = {
  id: string;
  secure_url: string;
  original_filename: string | null;
  format: string;
  width: number | null;
  height: number | null;
  file_size: number | null;
  alt_text: string | null;
  created_at: string;
  public_id?: string;
};

type ApiEnvelope<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    total_pages?: number;
  };
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    total_pages?: number;
  };
};

function unwrap<T>(json: ApiEnvelope<T> | T): T {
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

function getErrorMessage(data: unknown, fallback: string) {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }

  return fallback;
}

async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<{ data: T; response: Response; json: unknown }> {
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
      getErrorMessage(json, `Request failed (${response.status})`)
    );
  }

  return {
    data: unwrap<T>(json as ApiEnvelope<T> | T),
    response,
    json,
  };
}

function normalizeAsset(value: unknown): MediaAsset | null {
  if (!value || typeof value !== "object") return null;

  const item = value as Record<string, unknown>;

  const id = item.id;
  const url = item.secure_url ?? item.secureUrl;

  if (typeof id !== "string" || typeof url !== "string") return null;

  return {
    id,
    secure_url: url,
    original_filename:
      typeof item.original_filename === "string"
        ? item.original_filename
        : typeof item.originalFilename === "string"
          ? item.originalFilename
          : null,
    format: String(item.format ?? ""),
    width: typeof item.width === "number" ? item.width : null,
    height: typeof item.height === "number" ? item.height : null,
    file_size: (() => {
  const value = item.file_size ?? item.fileSize;
  if (value === null || value === undefined) return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
})(),
    alt_text:
      typeof item.alt_text === "string"
        ? item.alt_text
        : typeof item.altText === "string"
          ? item.altText
          : null,
    created_at: String(item.created_at ?? item.createdAt ?? ""),
    public_id:
      typeof item.public_id === "string"
        ? item.public_id
        : undefined,
  };
}

function formatBytes(bytes: number | null) {
  if (bytes === null || !Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function MediaLibraryPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingAsset, setEditingAsset] = useState<MediaAsset | null>(null);
  const [altText, setAltText] = useState("");

  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });

      if (search.trim()) params.set("search", search.trim());

      const result = await apiRequest<unknown>(
        `/media?${params.toString()}`
      );

      const raw = result.data as unknown;
      let records: unknown[] = [];

      if (Array.isArray(raw)) {
        records = raw;
      } else if (raw && typeof raw === "object") {
        const object = raw as Record<string, unknown>;

        if (Array.isArray(object.items)) records = object.items;
        else if (Array.isArray(object.assets)) records = object.assets;
        else if (Array.isArray(object.rows)) records = object.rows;
        else if (Array.isArray(object.media)) records = object.media;
        else if (Array.isArray(object.results)) records = object.results;
      }

      const normalized = records
        .map(normalizeAsset)
        .filter((item): item is MediaAsset => item !== null);

      setAssets(normalized);

      const json = result.json as ApiEnvelope<unknown>;
      const pagination = json?.meta ?? json?.pagination;

      const rawObject =
        raw && typeof raw === "object"
          ? (raw as Record<string, unknown>)
          : {};

      const totalValue =
        pagination?.total ??
        rawObject.total ??
        rawObject.totalCount ??
        normalized.length;

      const pagesValue =
        pagination?.totalPages ??
        pagination?.total_pages ??
        rawObject.totalPages ??
        rawObject.total_pages ??
        Math.max(1, Math.ceil(Number(totalValue) / PAGE_SIZE));

      setTotal(Number(totalValue));
      setTotalPages(Math.max(1, Number(pagesValue) || 1));
    } catch (err) {
      setAssets([]);
      setError(
        err instanceof Error ? err.message : "Unable to load media assets."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAssets();
    }, search ? 350 : 0);

    return () => window.clearTimeout(timer);
  }, [loadAssets, search]);

  function handleSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function openUploadPicker() {
    fileInputRef.current?.click();
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are supported.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size must not exceed 5 MB.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const result = await apiRequest<unknown>("/media/upload", {
        method: "POST",
        body: formData,
      });

      setSuccess(
        getErrorMessage(result.json, "Image uploaded successfully.")
      );

      setPage(1);

      // Load the first page after a successful upload.
      const params = new URLSearchParams({
        page: "1",
        limit: String(PAGE_SIZE),
      });

      const refreshed = await apiRequest<unknown>(
        `/media?${params.toString()}`
      );

      const refreshedRaw = refreshed.data as unknown;

      let refreshedRecords: unknown[] = [];

      if (Array.isArray(refreshedRaw)) {
        refreshedRecords = refreshedRaw;
      } else if (
        refreshedRaw &&
        typeof refreshedRaw === "object"
      ) {
        const object = refreshedRaw as Record<string, unknown>;
        if (Array.isArray(object.items)) refreshedRecords = object.items;
        else if (Array.isArray(object.assets)) refreshedRecords = object.assets;
        else if (Array.isArray(object.rows)) refreshedRecords = object.rows;
        else if (Array.isArray(object.media)) refreshedRecords = object.media;
        else if (Array.isArray(object.results)) refreshedRecords = object.results;
      }

      setAssets(
        refreshedRecords
          .map(normalizeAsset)
          .filter((item): item is MediaAsset => item !== null)
      );

      const refreshedJson = refreshed.json as ApiEnvelope<unknown>;
      const pagination =
        refreshedJson?.meta ?? refreshedJson?.pagination;

      const refreshedTotal =
        pagination?.total ??
        (refreshedRaw &&
        typeof refreshedRaw === "object"
          ? (refreshedRaw as Record<string, unknown>).total
          : undefined) ??
        refreshedRecords.length;

      const refreshedPages =
        pagination?.totalPages ??
        pagination?.total_pages ??
        Math.max(1, Math.ceil(Number(refreshedTotal) / PAGE_SIZE));

      setTotal(Number(refreshedTotal));
      setTotalPages(Math.max(1, Number(refreshedPages) || 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Image upload failed."
      );
    } finally {
      setUploading(false);
    }
  }

  function openEdit(asset: MediaAsset) {
    setEditingAsset(asset);
    setAltText(asset.alt_text ?? "");
    setError("");
    setSuccess("");
  }

  async function saveAltText() {
    if (!editingAsset) return;

    setSavingId(editingAsset.id);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest<unknown>(
        `/media/${encodeURIComponent(editingAsset.id)}/alt-text`,
        {
          method: "PATCH",
          body: JSON.stringify({ altText: altText.trim() }),
        }
      );

      setSuccess(
        getErrorMessage(result.json, "Alt text updated successfully.")
      );

      setEditingAsset(null);
      await loadAssets();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update alt text."
      );
    } finally {
      setSavingId(null);
    }
  }

  async function deleteAsset(asset: MediaAsset) {
    const confirmed = window.confirm(
      `Delete "${asset.original_filename || "this image"}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(asset.id);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest<unknown>(
        `/media/${encodeURIComponent(asset.id)}`,
        { method: "DELETE" }
      );

      setSuccess(
        getErrorMessage(result.json, "Media asset deleted successfully.")
      );

      if (previewAsset?.id === asset.id) setPreviewAsset(null);

      if (assets.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadAssets();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete media asset."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function copyImageUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setSuccess("Image URL copied.");
    } catch {
      setError("Unable to copy image URL.");
    }
  }

  const totalStorage = assets.reduce(
    (sum, asset) => sum + (asset.file_size ?? 0),
    0
  );

  return (
     <div className="media-library-page min-h-screen space-y-6 bg-slate-50 p-4 md:p-7">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
            <ImageIcon size={16} />
            <span>Content Management</span>
            <span>/</span>
            <span className="font-medium text-slate-700">
              Media Library
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Media Library
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage and organize your website images and media assets.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void loadAssets()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={openUploadPicker}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#a90d26] disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Upload size={17} />
            )}
            {uploading ? "Uploading..." : "Upload Image"}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleUpload}
          />
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <Check size={17} />
          <span className="flex-1">{success}</span>
          <button
            onClick={() => setSuccess("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Fortuna Theme KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {/* Total Assets - Fortuna Red */}
        <div className="relative overflow-hidden rounded-xl border border-[#C8102E] bg-gradient-to-br from-[#C8102E] to-[#8F1028] p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg">
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-white/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white/80">
                Total Assets
              </p>
              <h3 className="mt-3 text-3xl font-bold">
                {total.toLocaleString("en-IN")}
              </h3>
              <p className="mt-2 text-xs text-white/75">
                Assets available in your library
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/15 p-3">
              <Images size={25} className="text-white" />
            </div>
          </div>
          <div className="relative mt-4 h-1 w-full overflow-hidden rounded-full bg-white/20">
            <div className="h-full w-2/3 rounded-full bg-white/80" />
          </div>
        </div>

        {/* Storage - Fortuna Blue */}
        <div className="relative overflow-hidden rounded-xl border border-[#005F99] bg-gradient-to-br from-[#005F99] to-[#073B63] p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg">
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-white/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white/80">
                Current Page Storage
              </p>
              <h3 className="mt-3 text-3xl font-bold">
                {formatBytes(totalStorage)}
              </h3>
              <p className="mt-2 text-xs text-white/75">
                Combined size of visible assets
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/15 p-3">
              <HardDrive size={25} className="text-white" />
            </div>
          </div>
          <div className="relative mt-4 h-1 w-full overflow-hidden rounded-full bg-white/20">
            <div className="h-full w-2/3 rounded-full bg-white/80" />
          </div>
        </div>

        {/* Formats - Fortuna Maroon */}
        <div className="relative overflow-hidden rounded-xl border border-[#A52A45] bg-gradient-to-br from-[#A52A45] to-[#672033] p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg">
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-white/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white/80">
                Supported Formats
              </p>
              <h3 className="mt-3 text-2xl font-bold">
                JPG · PNG · WebP
              </h3>
              <p className="mt-2 text-xs text-white/75">
                Maximum upload size: 5 MB
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/15 p-3">
              <FileImage size={25} className="text-white" />
            </div>
          </div>
          <div className="relative mt-4 h-1 w-full overflow-hidden rounded-full bg-white/20">
            <div className="h-full w-2/3 rounded-full bg-white/80" />
          </div>
        </div>
      </div>

      {/* Search and Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Search by filename or alt text..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#005F99] focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="text-sm text-slate-500">
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {assets.length}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">{total}</span>{" "}
          assets
        </div>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="flex min-h-64 items-center justify-center rounded-xl border border-slate-200 bg-white">
          <div className="text-center">
            <Loader2
              size={32}
              className="mx-auto animate-spin text-[#C8102E]"
            />
            <p className="mt-3 text-sm text-slate-500">
              Loading media assets...
            </p>
          </div>
        </div>
      ) : assets.length === 0 ? (
        <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-5 text-center">
          <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
            <ImageIcon size={32} />
          </div>

          <h3 className="mt-4 text-base font-semibold text-slate-800">
            {search
              ? "No matching images found"
              : "Your media library is empty"}
          </h3>

          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {search
              ? "Try a different search term."
              : "Upload your first image to start building your media library."}
          </p>

          {!search && (
            <button
              onClick={openUploadPicker}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a90d26]"
            >
              <Upload size={16} />
              Upload Image
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => setPreviewAsset(asset)}
                className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100"
                title="Preview image"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset.secure_url}
                  alt={
                    asset.alt_text ||
                    asset.original_filename ||
                    "Media asset"
                  }
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute bottom-2 right-2 rounded-md bg-black/65 px-2 py-1 text-xs font-medium uppercase text-white">
                  {asset.format || "Image"}
                </span>
              </button>

              <div className="space-y-3 p-4">
                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-semibold text-slate-800"
                    title={asset.original_filename || ""}
                  >
                    {asset.original_filename || "Untitled image"}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {asset.alt_text || "No alt text"}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>
                    {asset.width && asset.height
                      ? `${asset.width} × ${asset.height}`
                      : "Dimensions unavailable"}
                  </span>
                  <span>{formatBytes(asset.file_size)}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">
                    {formatDate(asset.created_at)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(asset)}
                      title="Edit alt text"
                      className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-[#005F99]"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      onClick={() => void copyImageUrl(asset.secure_url)}
                      title="Copy image URL"
                      className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-[#005F99]"
                    >
                      <Copy size={16} />
                    </button>

                    <button
                      onClick={() => void deleteAsset(asset)}
                      disabled={deletingId === asset.id}
                      title="Delete image"
                      className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      {deletingId === asset.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setPage((current) => Math.max(1, current - 1))
              }
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Alt Text Editor */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Edit Alt Text
              </h2>
              <button
                onClick={() => setEditingAsset(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <p className="mt-2 truncate text-sm text-slate-500">
              {editingAsset.original_filename}
            </p>

            <label className="mt-5 block text-sm font-semibold text-slate-700">
              Image alternative text
            </label>

            <textarea
              value={altText}
              onChange={(event) => setAltText(event.target.value)}
              rows={4}
              maxLength={500}
              placeholder="Describe the image for accessibility..."
              className="mt-2 w-full resize-none rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-[#005F99] focus:ring-2 focus:ring-blue-100"
            />

            <div className="mt-1 text-right text-xs text-slate-400">
              {altText.length}/500
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setEditingAsset(null)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={() => void saveAltText()}
                disabled={savingId === editingAsset.id}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a90d26] disabled:opacity-60"
              >
                {savingId === editingAsset.id ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Check size={16} />
                )}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            className="w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-slate-900">
                  {previewAsset.original_filename || "Image preview"}
                </h2>
                <p className="text-xs text-slate-500">
                  {previewAsset.width && previewAsset.height
                    ? `${previewAsset.width} × ${previewAsset.height}`
                    : "Image"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    void copyImageUrl(previewAsset.secure_url)
                  }
                  title="Copy image URL"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <Copy size={18} />
                </button>

                <a
                  href={previewAsset.secure_url}
                  target="_blank"
                  rel="noreferrer"
                  title="Open original image"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <ExternalLink size={18} />
                </a>

                <button
                  onClick={() => setPreviewAsset(null)}
                  title="Close preview"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <div className="flex max-h-[75vh] items-center justify-center bg-slate-100 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewAsset.secure_url}
                alt={previewAsset.alt_text || "Media preview"}
                className="max-h-[68vh] max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
