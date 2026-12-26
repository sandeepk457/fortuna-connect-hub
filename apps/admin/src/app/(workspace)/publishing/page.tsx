"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Globe,
  Package,
  FolderTree,
  BadgePercent,
  Tags,
  Image as ImageIcon,
  FileText,
  Eye,
  Send,
  CalendarClock,
  History,
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ChevronRight,
  Layers3,
  ArrowUpRight,
  Radio,
  Loader2,
  Check,
} from "lucide-react";

type ContentType =
  | "All"
  | "Products"
  | "Categories"
  | "Promotions"
  | "Pricing"
  | "Banners"
  | "Website Content";

type TabType = "pending" | "scheduled" | "history";

type PublishingRecord = {
  id: string;
  title: string;
  type: ContentType;
  description: string;
  status: string;
  sourceId?: string;
  createdAt?: string;
  latestVersionId?: string;
  latestVersionNumber?: number;
  latestVersionStatus?: string;
  contentSnapshot?: Record<string, unknown>;
};

type ScheduleRecord = {
  id: string;
  recordId: string;
  versionId?: string;
  title: string;
  scheduledAt?: string;
  status?: string;
};

type HistoryRecord = {
  id: string;
  action: string;
  previousStatus?: string;
  newStatus?: string;
  remarks?: string;
  createdAt?: string;
};

type ApiStats = {
  totalRecords?: number;
  publishedCount?: number;
  draftCount?: number;
  scheduledCount?: number;
  pendingSchedules?: number;
  failedSchedules?: number;
};

const API_BASE = "/api/backend";

const contentTypes: {
  name: ContentType;
  description: string;
  icon: typeof Package;
}[] = [
  { name: "Products", description: "Product catalogue", icon: Package },
  { name: "Categories", description: "Product categories", icon: FolderTree },
  { name: "Promotions", description: "Offers and campaigns", icon: BadgePercent },
  { name: "Pricing", description: "Product prices", icon: Tags },
  { name: "Banners", description: "Website banners", icon: ImageIcon },
  { name: "Website Content", description: "Pages and content", icon: FileText },
];

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function unwrapData(payload: unknown): unknown {
  let current: unknown = payload;
  for (let i = 0; i < 4; i += 1) {
    const obj = asObject(current);
    if (!obj) break;
    if ("data" in obj) {
      current = obj.data;
      continue;
    }
    break;
  }
  return current;
}

function findArray(payload: unknown): unknown[] {
  const data = unwrapData(payload);
  if (Array.isArray(data)) return data;
  const obj = asObject(data);
  if (!obj) return [];
  for (const key of ["records", "items", "rows", "results", "publishingRecords"]) {
    if (Array.isArray(obj[key])) return obj[key] as unknown[];
  }
  return [];
}

function getText(obj: Record<string, unknown>, keys: string[], fallback = "") {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number") return String(value);
  }
  return fallback;
}

function normalizeType(value: unknown): ContentType {
  const type = String(value ?? "").toLowerCase();
  if (type === "products" || type === "product") return "Products";
  if (type === "categories" || type === "category") return "Categories";
  if (type === "promotions" || type === "promotion") return "Promotions";
  if (type === "pricing" || type === "price") return "Pricing";
  if (type === "banners" || type === "banner") return "Banners";
  if (type === "website_content" || type === "website content") return "Website Content";
  return "All";
}

function normalizeRecord(value: unknown, index: number): PublishingRecord | null {
  const obj = asObject(value);
  if (!obj) return null;
  const id = getText(obj, ["id", "publishing_record_id"]);
  if (!id) return null;
  const type = normalizeType(obj.content_type ?? obj.contentType ?? obj.type);
  const snapshot = asObject(obj.contentSnapshot ?? obj.content_snapshot) || undefined;
  const baseTitle = getText(obj, ["title", "name"], "Untitled content");
  const pricingProductName = snapshot
    ? getText(snapshot, ["productName", "product_name", "name"], "")
    : "";
  const pricingCode = snapshot
    ? getText(snapshot, ["pricingCode", "pricing_code"], baseTitle)
    : baseTitle;
  const title = type === "Pricing" && pricingProductName
    ? pricingProductName
    : baseTitle;
  let description = getText(obj, ["description", "summary"], "");
  if (type === "Pricing" && snapshot) {
    const details = [
      pricingCode && `Code: ${pricingCode}`,
      getText(snapshot, ["sku"], "") && `SKU: ${getText(snapshot, ["sku"], "")}`,
      snapshot.mrp !== undefined && snapshot.mrp !== null && `MRP: ₹${String(snapshot.mrp)}`,
      snapshot.sellingPrice !== undefined && snapshot.sellingPrice !== null && `Selling: ₹${String(snapshot.sellingPrice)}`,
      getText(snapshot, ["categoryName", "category_name"], "") && `Category: ${getText(snapshot, ["categoryName", "category_name"], "")}`,
      getText(snapshot, ["effectiveFrom", "effective_from"], "") && `From: ${formatDate(getText(snapshot, ["effectiveFrom", "effective_from"]))}`,
      getText(snapshot, ["effectiveTo", "effective_to"], "") && `To: ${formatDate(getText(snapshot, ["effectiveTo", "effective_to"]))}`,
    ].filter(Boolean);
    description = details.join(" · ") || "Pricing source synchronized";
  } else if (!description) {
    description = "Source content synchronized";
  }
  return {
    id,
    title,
    type,
    description,
    status: getText(obj, ["status"], "draft"),
    sourceId: getText(obj, ["source_id", "sourceId"]),
    createdAt: getText(obj, ["created_at", "createdAt"]),
    latestVersionId: getText(obj, ["latestVersionId", "latest_version_id"]),
    latestVersionNumber: Number(
  obj.latestVersionNumber ?? obj.latest_version_number ?? 0
) || undefined,
latestVersionStatus: getText(
  obj,
  ["latestVersionStatus", "latest_version_status"],
  getText(obj, ["status"], "draft")
),
contentSnapshot: snapshot || undefined,
  };
}

function formatDate(value?: string) {
  if (!value) return "Date not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
}

async function apiRequest(path: string, init?: RequestInit) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  const text = await response.text();
  let payload: unknown;
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `Backend returned a non-JSON response (${response.status}). Check API URL: ${API_BASE}`
    );
  }

  if (!response.ok) {
    const obj = asObject(payload);
    throw new Error(
      getText(obj || {}, ["message", "error"], `Request failed (${response.status})`)
    );
  }
  return payload;
}

export default function PublishingPage() {
  const [activeTab, setActiveTab] = useState<TabType>("pending");
  const [activeType, setActiveType] = useState<ContentType>("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [noticeKind, setNoticeKind] = useState<"success" | "error" | "info">("info");
  const [records, setRecords] = useState<PublishingRecord[]>([]);
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [stats, setStats] = useState<ApiStats>({});
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [historyFor, setHistoryFor] = useState<PublishingRecord | null>(null);
  const [historyRows, setHistoryRows] = useState<HistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadPublishingData = useCallback(async () => {
    setLoading(true);
    setConnectionError("");
    try {
      const [listResult, statsResult, schedulesResult] = await Promise.allSettled([
        apiRequest("/publishing?page=1&limit=100"),
        apiRequest("/publishing/stats"),
        apiRequest("/publishing/schedules"),
      ]);
      if (listResult.status === "rejected") throw listResult.reason;
      const rawRecords = findArray(listResult.value);
      setRecords(rawRecords.map((item, index) => normalizeRecord(item, index)).filter((item): item is PublishingRecord => Boolean(item)));
      if (statsResult.status === "fulfilled") {
        const obj = asObject(unwrapData(statsResult.value));
        if (obj) setStats(obj as ApiStats);
      }
      if (schedulesResult.status === "fulfilled") {
        const rawSchedules = findArray(schedulesResult.value);
        setSchedules(rawSchedules.map((item, index) => {
          const obj = asObject(item) || {};
          const recordId = getText(obj, ["publishingRecordId", "publishing_record_id", "recordId", "record_id"]);
          const record = rawRecords.map((row, i) => normalizeRecord(row, i)).find((row) => row?.id === recordId);
          return {
            id: getText(obj, ["id", "schedule_id"], `schedule-${index}`),
            recordId,
            versionId: getText(obj, ["publishingVersionId", "publishing_version_id", "versionId"]),
            title: record?.title || "Scheduled content",
            scheduledAt: getText(obj, ["scheduledAt", "scheduled_at"]),
            status: getText(obj, ["status"], "scheduled"),
          };
        }));
      } else {
        setSchedules([]);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load publishing data.";
      setConnectionError(message);
      setNotice(message);
      setNoticeKind("error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadPublishingData(); }, [loadPublishingData]);

  const handleSync = async () => {
    setSyncing(true); setNotice("");
    try {
      const result = await apiRequest("/publishing/sync", { method: "POST", body: JSON.stringify({}) });
      const summary = asObject(unwrapData(result)) || {};
      setNotice(`Source sync completed. Created: ${Number(summary.created ?? 0)}, Updated: ${Number(summary.updated ?? 0)}, Unchanged: ${Number(summary.unchanged ?? 0)}.`);
      setNoticeKind("success");
      await loadPublishingData();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Source sync failed."); setNoticeKind("error");
    } finally { setSyncing(false); }
  };

  const updateStatus = async (record: PublishingRecord, status: "published" | "unpublished") => {
    if (!record.latestVersionId) {
      setNotice(`Cannot ${status === "published" ? "publish" : "unpublish"} ${record.title}: no publishing version is available. Run Sync Source Modules and refresh.`);
      setNoticeKind("error"); return;
    }
    setBusyId(record.id); setNotice("");
    try {
      await apiRequest(`/publishing/${encodeURIComponent(record.id)}/status`, {
        method: "PATCH", body: JSON.stringify({ versionId: record.latestVersionId, status }),
      });
      setNotice(`${record.title} status updated to ${status}. This updates Publishing Center status only; it does not push content to the live storefront.`);
      setNoticeKind("success");
      await loadPublishingData();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to update publishing status."); setNoticeKind("error");
    } finally { setBusyId(null); }
  };

  const scheduleRecord = async (record: PublishingRecord) => {
    if (!record.latestVersionId) {
      setNotice(`No publishing version exists for ${record.title}. Run Sync Source Modules and refresh.`); setNoticeKind("error"); return;
    }
    const entered = window.prompt("Enter schedule date and time (YYYY-MM-DDTHH:mm), local time:");
    if (!entered) return;
    const date = new Date(entered);
    if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
      setNotice("Please enter a valid future date and time."); setNoticeKind("error"); return;
    }
    setBusyId(record.id);
    try {
      await apiRequest(`/publishing/${encodeURIComponent(record.id)}/schedules`, {
        method: "POST", body: JSON.stringify({ versionId: record.latestVersionId, scheduledAt: date.toISOString() }),
      });
      setNotice(`Schedule created for ${record.title}.`); setNoticeKind("success"); await loadPublishingData();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to create schedule."); setNoticeKind("error"); }
    finally { setBusyId(null); }
  };

  const cancelSchedule = async (schedule: ScheduleRecord) => {
    if (!window.confirm(`Cancel schedule for ${schedule.title}?`)) return;
    setBusyId(schedule.id);
    try {
      await apiRequest(`/publishing/schedules/${encodeURIComponent(schedule.id)}`, { method: "DELETE" });
      setNotice(`Schedule cancelled for ${schedule.title}.`); setNoticeKind("success"); await loadPublishingData();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to cancel schedule."); setNoticeKind("error"); }
    finally { setBusyId(null); }
  };

  const openHistory = async (record: PublishingRecord) => {
    setHistoryFor(record); setHistoryRows([]); setHistoryLoading(true);
    try {
      const result = await apiRequest(`/publishing/${encodeURIComponent(record.id)}/history?limit=100`);
      setHistoryRows(findArray(result).map((item, index) => {
        const obj = asObject(item) || {};
        return { id: getText(obj, ["id"], `history-${index}`), action: getText(obj, ["action"], "updated"), previousStatus: getText(obj, ["previousStatus", "previous_status"]), newStatus: getText(obj, ["newStatus", "new_status"]), remarks: getText(obj, ["remarks"]), createdAt: getText(obj, ["createdAt", "created_at"]) };
      }));
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to load history."); setNoticeKind("error"); }
    finally { setHistoryLoading(false); }
  };

  const filteredRecords = useMemo(
  () =>
    records.filter((record) => {
      const matchesType =
        activeType === "All" || record.type === activeType;

      const matchesSearch =
        `${record.title} ${record.description}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const recordStatus = record.status.toLowerCase();
      const versionStatus = (
        record.latestVersionStatus || record.status
      ).toLowerCase();

      const matchesTab =
        activeTab === "pending"
          ? ["draft", "pending"].includes(versionStatus)
          : activeTab === "history"
            ? ["published", "unpublished", "archived"].includes(recordStatus)
            : false;

      return matchesType && matchesSearch && matchesTab;
    }),
  [records, activeType, search, activeTab]
);

  const pendingCount = stats.draftCount ?? records.filter((record) => ["draft", "pending"].includes(record.status.toLowerCase())).length;
  const publishedCount = stats.publishedCount ?? records.filter((record) => record.status.toLowerCase() === "published").length;
  const scheduledCount = stats.pendingSchedules ?? schedules.filter((item) => item.status === "scheduled").length;

  function toggleSelection(id: string) { setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]); }
  function handlePreview() {
    const isLocalAdmin =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const localUrl = process.env.NEXT_PUBLIC_STOREFRONT_LOCAL_URL || "http://localhost:3001";
    const productionUrl = process.env.NEXT_PUBLIC_STOREFRONT_URL || "https://pepsico-storefront.vercel.app";
    const configuredUrl = (isLocalAdmin ? localUrl : productionUrl).replace(/\/+$/, "");
    const previewUrl = configuredUrl.includes("#") ? configuredUrl : `${configuredUrl}/#catalog`;
    window.open(previewUrl, "_blank", "noopener,noreferrer");
  }
  const publishSelected = async () => {
    const chosen = records.filter((record) => selected.includes(record.id));
    if (!chosen.length) return;
    for (const record of chosen) await updateStatus(record, "published");
    setSelected([]);
  };

  const statCards = [
    {
      label: "Pending Changes",
      value: String(pendingCount),
      description: "Awaiting review and publishing",
      icon: Clock3,
      gradient: "from-[#C8102E] to-[#A52A45]",
    },
    {
      label: "Published Items",
      value: String(publishedCount),
      description: "Live website content",
      icon: CheckCircle2,
      gradient: "from-[#005F99] to-[#0786A5]",
    },
    {
      label: "Scheduled",
      value: String(scheduledCount),
      description: "Upcoming publishing tasks",
      icon: CalendarClock,
      gradient: "from-[#A52A45] to-[#C8102E]",
    },
    {
      label: "Content Types",
      value: "6",
      description: "Connected content categories",
      icon: Layers3,
      gradient: "from-[#0786A5] to-[#005F99]",
    },
  ];

  const visibleSchedules = schedules.filter((item) =>
    `${item.title} ${item.status ?? ""}`.toLowerCase().includes(search.toLowerCase()) &&
    (item.status === "scheduled" || item.status === "processing") &&
    (activeType === "All" || records.find((record) => record.id === item.recordId)?.type === activeType)
  );

  return (
    <div className="publishing-center-page min-h-screen space-y-6 bg-slate-50/50 p-4 pb-10 md:p-6">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8102E]">
            <Globe size={15} />
            <span>Fortuna Connect Hub</span>
            <ChevronRight size={13} />
            <span>Content Management</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#4A1F2A] md:text-3xl">
            Publishing Center
          </h1>
          <p className="mt-1 text-sm text-[#80505A]">
            Manage, review and publish your website content from one central workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handlePreview}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#005F99] shadow-sm transition hover:border-[#005F99] hover:bg-[#F1F8FC]"
          >
            <Eye size={16} />
            Preview Website
          </button>
          <button
            type="button"
            onClick={() => void loadPublishingData()}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#005F99] shadow-sm transition hover:bg-[#F1F8FC] disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleSync()}
            disabled={syncing}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-[#C8102E] to-[#005F99] px-5 text-xs font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {syncing ? <Loader2 size={16} className="animate-spin" /> : <Radio size={16} />}
            {syncing ? "Syncing..." : "Sync Source Modules"}
          </button>
          <button
            type="button"
            onClick={() => void publishSelected()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#C8102E] shadow-sm transition hover:bg-[#FFF1F3]"
          >
            <Send size={16} />
            Publish Changes
          </button>
        </div>
      </header>

      <section className="relative overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white p-4 shadow-sm">
        <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#C8102E] to-[#005F99]" />
        <div className="flex flex-col justify-between gap-4 pl-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF3F9] text-[#005F99]">
              <Globe size={22} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#4A1F2A]">Publishing Backend Connection</h2>
              <p className="mt-1 text-xs text-[#71808D]">
                {connectionError || "Publishing records, source synchronization, schedules and record history use the backend APIs."}
              </p>
            </div>
          </div>
          <span className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${
            connectionError
              ? "border-amber-200 bg-amber-50 text-amber-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}>
            <span className={`h-2 w-2 animate-pulse rounded-full ${connectionError ? "bg-amber-500" : "bg-emerald-500"}`} />
            {connectionError ? "Connection Issue" : "Backend Connected"}
          </span>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`group relative isolate overflow-hidden rounded-2xl bg-gradient-to-br ${stat.gradient} p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl`}
            >
              <div className="pointer-events-none absolute -right-7 -top-8 -z-10 h-32 w-32 rounded-full border border-white/10 bg-white/10 transition duration-500 group-hover:scale-125" />
              <div className="pointer-events-none absolute -bottom-12 right-12 -z-10 h-28 w-28 rounded-full bg-white/5" />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white/90">{stat.label}</p>
                  <h3 className="mt-3 text-4xl font-bold tracking-tight text-white">{loading ? "—" : stat.value}</h3>
                  <p className="mt-2 text-xs leading-5 text-white/75">{stat.description}</p>
                </div>
                <div className="rounded-xl border border-white/15 bg-white/15 p-3 shadow-inner transition group-hover:bg-white/25">
                  <Icon size={27} className="text-white" />
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/70">Fortuna Analytics</span>
                <ArrowUpRight size={15} className="text-white/70" />
              </div>
            </div>
          );
        })}
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white shadow-sm">
        <div className="border-b border-[#E6EBEF] px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="h-5 w-1 rounded-full bg-[#C8102E]" />
            <h2 className="text-lg font-bold text-[#4A1F2A]">Content Management</h2>
          </div>
          <p className="mt-1 text-xs text-[#71808D]">Select the content category you want to review and publish.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
          {contentTypes.map((type) => {
            const Icon = type.icon;
            const isActive = activeType === type.name;
            return (
              <button
                key={type.name}
                type="button"
                onClick={() => {
                  setActiveType(isActive ? "All" : type.name);
                  setSelected([]);
                }}
                className={`group flex items-center gap-3 rounded-xl border p-4 text-left transition-all duration-200 ${
                  isActive
                    ? "border-[#C8102E] bg-[#FFF1F3] shadow-sm"
                    : "border-[#E1E7EC] bg-white hover:-translate-y-0.5 hover:border-[#9FC5DB] hover:bg-[#F5FAFD] hover:shadow-sm"
                }`}
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
                  isActive ? "bg-[#C8102E] text-white shadow-sm" : "bg-[#EAF3F9] text-[#005F99] group-hover:bg-[#005F99] group-hover:text-white"
                }`}>
                  <Icon size={21} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#4A1F2A]">{type.name}</p>
                  <p className="mt-1 text-xs text-[#80505A]">{type.description}</p>
                </div>
                <ChevronRight size={17} className={`shrink-0 transition ${isActive ? "text-[#C8102E]" : "text-[#9AA8B3] group-hover:translate-x-1 group-hover:text-[#005F99]"}`} />
              </button>
            );
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E6EBEF] px-5 py-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <div className="h-5 w-1 rounded-full bg-[#005F99]" />
              <h2 className="text-lg font-bold text-[#4A1F2A]">Publishing Workspace</h2>
            </div>
            <p className="mt-1 text-xs text-[#71808D]">Review content changes before publishing to your website.</p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-lg bg-[#F1F4F7] p-1">
            {[
              { id: "pending", label: "Pending Changes" },
              { id: "scheduled", label: "Scheduled" },
              { id: "history", label: "History" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as TabType);
                  setSelected([]);
                }}
                className={`rounded-md px-3 py-2 text-xs font-bold transition ${
                  activeTab === tab.id ? "bg-[#C8102E] text-white shadow-sm" : "text-[#68434C] hover:bg-white hover:text-[#C8102E]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-b border-[#E6EBEF] px-5 py-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8A9AA7]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search content..."
              className="h-10 w-full rounded-lg border border-[#D7E0E8] bg-white pl-9 pr-3 text-sm text-[#4A1F2A] outline-none transition placeholder:text-[#9AA8B3] focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setActiveType("All");
                setSelected([]);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-3 text-xs font-semibold text-[#005F99] transition hover:bg-[#F1F8FC]"
            >
              <RefreshCw size={14} /> Reset
            </button>
            <span className="rounded-md bg-[#F1F4F7] px-3 py-2 text-xs font-semibold text-[#68434C]">{selected.length} selected</span>
          </div>
        </div>

        {activeTab === "scheduled" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="bg-[#C8102E]">
                <tr>
                  {["Content", "Scheduled At", "Status", "Action"].map((heading) => (
                    <th key={heading} className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-widest text-white">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF0F3]">
                {visibleSchedules.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FFF8F9]">
                    <td className="px-5 py-4 text-sm font-bold text-[#5B2632]">{item.title}</td>
                    <td className="px-5 py-4 text-xs text-[#80505A]">{formatDate(item.scheduledAt)}</td>
                    <td className="px-5 py-4 text-xs font-semibold text-[#68434C]">{item.status || "scheduled"}</td>
                    <td className="px-5 py-4"><button type="button" disabled={busyId === item.id} onClick={() => void cancelSchedule(item)} className="text-xs font-bold text-[#C8102E] hover:underline disabled:opacity-50">Cancel</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visibleSchedules.length === 0 && <div className="px-5 py-14 text-center text-sm text-[#80505A]">{loading ? "Loading schedules..." : "No scheduled publishing records."}</div>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-[#C8102E]">
                <tr>
                  <th className="w-12 px-5 py-3.5" />
                  {["Content", "Type", "Description", "Status", "Action"].map((heading) => (
                    <th key={heading} className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-widest text-white">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF0F3]">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="transition hover:bg-[#FFF8F9]">
                    <td className="px-5 py-4">
                      <input
                        type="checkbox"
                        checked={selected.includes(record.id)}
                        onChange={() => toggleSelection(record.id)}
                        className="h-4 w-4 accent-[#C8102E]"
                      />
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-[#5B2632]">{record.title}</td>
                    <td className="px-5 py-4 text-xs font-medium text-[#7C2D12]">{record.type}</td>
                    <td className="px-5 py-4 text-xs text-[#80505A]">{record.description}</td>
                    <td className="px-5 py-4 text-xs font-semibold text-[#68434C]">
                    {record.latestVersionStatus || record.status}
                     {record.latestVersionNumber
                        ? ` · V${record.latestVersionNumber}`
                      : ""}
                        </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <button type="button" onClick={handlePreview} className="text-xs font-bold text-[#005F99] transition hover:underline">Preview</button>
                        {activeTab === "pending" && <button type="button" disabled={busyId === record.id} onClick={() => void scheduleRecord(record)} className="text-xs font-bold text-[#005F99] hover:underline disabled:opacity-50">Schedule</button>}
                        {activeTab === "pending" && <button type="button" disabled={busyId === record.id} onClick={() => void updateStatus(record, "published")} className="text-xs font-bold text-[#C8102E] hover:underline disabled:opacity-50">Publish</button>}
                        {activeTab === "history" && <><button type="button" onClick={() => void openHistory(record)} className="text-xs font-bold text-[#005F99] hover:underline">History</button>{record.status.toLowerCase() === "published" && <button type="button" disabled={busyId === record.id} onClick={() => void updateStatus(record, "unpublished")} className="text-xs font-bold text-[#C8102E] hover:underline disabled:opacity-50">Unpublish</button>}</>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredRecords.length === 0 && (
              <div className="flex flex-col items-center px-5 py-14 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FCE8EC] to-[#EAF3F9] text-[#005F99]">
                  {loading ? <Loader2 size={30} className="animate-spin" /> : <Layers3 size={30} />}
                </div>
                <h3 className="text-base font-bold text-[#4A1F2A]">
                  {loading ? "Loading publishing records..." : "No publishing records found"}
                </h3>
                <p className="mt-2 max-w-md text-xs leading-6 text-[#80505A]">
                  {loading
                    ? "Please wait while the Publishing Center loads data from the backend."
                    : "Run Sync Source Modules to bring Products, Categories, Promotions and Pricing into the publishing workflow."}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 border-t border-[#E6EBEF] bg-[#FAFBFC] px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs font-medium text-[#80505A]">
            Showing {activeTab === "scheduled" ? visibleSchedules.length : filteredRecords.length} records
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePreview}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#005F99] transition hover:bg-[#F1F8FC]"
            >
              <Eye size={15} /> Preview
            </button>
            <button
              type="button"
              onClick={() => void publishSelected()}
              disabled={selected.length === 0 || busyId !== null}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-[#C8102E] to-[#005F99] px-4 text-xs font-bold text-white shadow-sm transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={15} /> Publish Selected
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="group rounded-2xl border border-[#D7E0E8] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF3F9] text-[#005F99]"><CalendarClock size={22} /></div>
            <div>
              <h3 className="text-sm font-bold text-[#4A1F2A]">Scheduled Publishing</h3>
              <p className="mt-1 text-xs text-[#80505A]">Plan future website updates.</p>
            </div>
            <div className="ml-auto rounded-lg bg-[#F1F8FC] p-2 text-[#005F99]"><ArrowUpRight size={17} /></div>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-[#E6EBEF] pt-4">
            <span className="text-xs font-medium text-[#80505A]">{schedules.length ? `${schedules.length} scheduled item(s)` : "No scheduled items"}</span>
            <span className="rounded-full bg-[#EAF3F9] px-3 py-1.5 text-xs font-bold text-[#005F99]">{scheduledCount} Scheduled</span>
          </div>
        </div>
        <div className="group rounded-2xl border border-[#D7E0E8] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F3] text-[#C8102E]"><History size={22} /></div>
            <div>
              <h3 className="text-sm font-bold text-[#4A1F2A]">Publishing History</h3>
              <p className="mt-1 text-xs text-[#80505A]">Track published versions and changes.</p>
            </div>
            <div className="ml-auto rounded-lg bg-[#FFF1F3] p-2 text-[#C8102E]"><ArrowUpRight size={17} /></div>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-[#E6EBEF] pt-4">
            <span className="text-xs font-medium text-[#80505A]">History view uses publishing record statuses.</span>
            <span className="rounded-full bg-[#FFF1F3] px-3 py-1.5 text-xs font-bold text-[#C8102E]">{records.filter((r) => ["published", "unpublished", "archived"].includes(r.status.toLowerCase())).length} Items</span>
          </div>
        </div>
      </section>

      {historyFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="Publishing history">
          <div className="max-h-[80vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div><h3 className="font-bold text-[#4A1F2A]">Publishing History</h3><p className="mt-1 text-xs text-slate-500">{historyFor.title}</p></div>
              <button type="button" onClick={() => setHistoryFor(null)} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Close</button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-5">
              {historyLoading ? <p className="text-sm text-slate-500">Loading history...</p> : historyRows.length === 0 ? <p className="text-sm text-slate-500">No history entries found for this record.</p> : <div className="space-y-3">{historyRows.map((row) => <div key={row.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-bold text-[#4A1F2A]">{row.action}</span><span className="text-xs text-slate-500">{formatDate(row.createdAt)}</span></div><p className="mt-1 text-xs text-slate-600">{row.previousStatus || "—"} → {row.newStatus || "—"}</p>{row.remarks && <p className="mt-2 text-xs text-slate-600">{row.remarks}</p>}</div>)}</div>}
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className={`flex items-start gap-3 rounded-xl border p-4 ${
          noticeKind === "success"
            ? "border-emerald-200 bg-emerald-50"
            : noticeKind === "error"
              ? "border-red-200 bg-red-50"
              : "border-amber-200 bg-amber-50"
        }`}>
          {noticeKind === "success" ? <Check size={19} className="mt-0.5 shrink-0 text-emerald-600" /> : <AlertCircle size={19} className="mt-0.5 shrink-0 text-amber-600" />}
          <div className="flex-1">
            <p className={`text-sm font-bold ${noticeKind === "success" ? "text-emerald-800" : noticeKind === "error" ? "text-red-800" : "text-amber-800"}`}>
              {noticeKind === "success" ? "Sync completed" : noticeKind === "error" ? "Publishing API error" : "Publishing information"}
            </p>
            <p className={`mt-1 text-xs ${noticeKind === "success" ? "text-emerald-700" : noticeKind === "error" ? "text-red-700" : "text-amber-700"}`}>{notice}</p>
          </div>
          <button type="button" onClick={() => setNotice("")} className="text-xs font-bold text-slate-600 hover:underline">Dismiss</button>
        </div>
      )}

      <div className="flex items-center gap-2 px-1 text-[11px] text-[#80505A]">
        <Radio size={14} className="text-[#005F99]" />
        Source synchronization and publishing record management are connected. Live storefront delivery is a separate integration step.
      </div>
    </div>
  );
}
