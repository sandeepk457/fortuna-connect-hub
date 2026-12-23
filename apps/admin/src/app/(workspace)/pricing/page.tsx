"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine, CalendarDays, CheckCircle2, CirclePlus, Download,
  Edit3, History, IndianRupee, Layers3, Package, RefreshCw, Save,
  Search, SlidersHorizontal, Trash2, Upload, X,
} from "lucide-react";

type PricingStatus = "Published" | "Draft" | "Scheduled" | "Expired";
type ApiEnvelope<T> = { data?: T; meta?: { [key: string]: unknown }; message?: string };
type Tab = "All Pricing" | PricingStatus;
type Slab = { id?: string; minQty: string; maxQty: string; price: string };
type PricingRecord = {
  id: string; productId: string; sku: string; product: string; category: string;
  mrp: number; sellingPrice: number; taxRate: number; effectiveFrom: string;
  effectiveTo: string; status: PricingStatus; slabs: Slab[];
};
type ProductOption = { id: string; sku: string; name: string; category: string; mrp: number; sellingPrice: number; tax: number };
type PricingForm = {
  productId: string; sku: string; product: string; category: string; mrp: string;
  sellingPrice: string; taxRate: string; effectiveFrom: string; effectiveTo: string;
  status: PricingStatus; slabs: Slab[];
};
type ImportPreview = {
  totalRows: number;
  validRows: number;
  validRecords: number;
  invalidRows: number;
  records: unknown[];
  errors: {
    row: number;
    sku: string;
    errors: string[];
  }[];
  canImport: boolean;
};
const API = "/api/backend";
const field = "h-9 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-xs text-[#263746] outline-none transition focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10 disabled:bg-[#F4F6F8]";
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value || 0);
const today = new Date().toISOString().slice(0, 10);
const emptyForm: PricingForm = {
  productId: "", sku: "", product: "", category: "", mrp: "", sellingPrice: "", taxRate: "0",
  effectiveFrom: today, effectiveTo: "", status: "Draft", slabs: [{ minQty: "1", maxQty: "", price: "" }],
};

function unwrap<T>(json: ApiEnvelope<T> | T): T {
  if (json && typeof json === "object" && "data" in json) return (json as ApiEnvelope<T>).data as T;
  return json as T;
}
function dateOnly(value: unknown): string {
  if (!value) return "";
  const s = String(value);
  return s.length >= 10 ? s.slice(0, 10) : s;
}
function normalizePricing(raw: any): PricingRecord {
  return {
    id: String(raw.id ?? raw.pricing_code ?? ""), productId: String(raw.product_id ?? raw.productId ?? ""),
    sku: String(raw.sku ?? ""), product: String(raw.product ?? raw.product_name ?? ""),
    category: String(raw.category ?? "Uncategorised"), mrp: Number(raw.mrp ?? 0),
    sellingPrice: Number(raw.sellingPrice ?? raw.selling_price ?? 0), taxRate: Number(raw.taxRate ?? raw.tax_rate ?? 0),
    effectiveFrom: dateOnly(raw.effectiveFrom ?? raw.effective_from), effectiveTo: dateOnly(raw.effectiveTo ?? raw.effective_to),
    status: (raw.status ?? "Draft") as PricingStatus,
    slabs: Array.isArray(raw.slabs) ? raw.slabs.map((slab: any) => ({ id: slab.id, minQty: String(slab.minQty ?? slab.min_qty ?? 1), maxQty: slab.maxQty == null ? "" : String(slab.maxQty), price: String(slab.price ?? slab.unitPrice ?? slab.unit_price ?? "") })) : [],
  };
}
function normalizeProduct(raw: any): ProductOption {
  return {
    id: String(raw.id ?? ""), sku: String(raw.sku ?? ""), name: String(raw.name ?? raw.product ?? ""),
    category: String(raw.category ?? raw.category_name ?? ""),
    // Product Master currently has no dedicated MRP column. Use its selling_price as the default MRP.
    mrp: Number(raw.mrp ?? raw.selling_price ?? raw.sellingPrice ?? 0),
    sellingPrice: Number(raw.selling_price ?? raw.sellingPrice ?? 0),
    tax: Number(raw.tax_rate ?? raw.taxRate ?? 0),
  };
}
async function apiRequest<T>(path: string, init?: RequestInit): Promise<{ data: T; meta?: ApiEnvelope<T>["meta"]; message?: string }> {
  const response = await fetch(`${API}${path}`, { ...init, cache: "no-store", headers: { ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(init?.headers ?? {}) } });
  const contentType = response.headers.get("content-type") ?? "";
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (contentType.includes("application/json")) { const body = await response.json().catch(() => null); message = body?.message ?? body?.error ?? message; }
    else message = (await response.text().catch(() => "")) || message;
    throw new Error(message);
  }
  if (contentType.includes("application/json")) {
    const json = await response.json() as ApiEnvelope<T>;
    return { data: unwrap(json), meta: json?.meta, message: json?.message };
  }
  return { data: (await response.blob()) as T };
}

export default function PricingManagementPage() {
  const [records, setRecords] = useState<PricingRecord[]>([]);
  const [productOptions, setProductOptions] = useState<ProductOption[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [tab, setTab] = useState<Tab>("All Pricing");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PricingForm>(emptyForm);
  const [notice, setNotice] = useState("");
  const [importSummary, setImportSummary] = useState("");
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [pricingPages, productResponse] = await Promise.all([
        (async () => {
          const all: PricingRecord[] = []; let current = 1; let totalPages = 1;
          do {
            const result = await apiRequest<any[]>(`/pricing?page=${current}&limit=100`);
            const rows = Array.isArray(result.data) ? result.data : [];
            all.push(...rows.map(normalizePricing));
            totalPages = Number((result.meta?.pagination as { totalPages?: number } | undefined)?.totalPages ?? 1);
            current += 1;
          } while (current <= totalPages && current <= 100);
          return all;
        })(),
        apiRequest<any>("/products?page=1&limit=100"),
      ]);
      const productRows = Array.isArray(productResponse.data) ? productResponse.data : Array.isArray((productResponse.data as any)?.products) ? (productResponse.data as any).products : Array.isArray((productResponse.data as any)?.rows) ? (productResponse.data as any).rows : [];
      setRecords(pricingPages);
      setProductOptions(productRows.map(normalizeProduct).filter((p: ProductOption) => p.id && p.sku));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load pricing data");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadData(); }, [loadData]);

  const categories = useMemo(() => ["All Categories", ...Array.from(new Set(records.map((r) => r.category).filter(Boolean)))], [records]);
  const filtered = useMemo(() => records.filter((record) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || [record.id, record.sku, record.product, record.category].some((v) => v.toLowerCase().includes(q));
    return matchesSearch && (category === "All Categories" || record.category === category) && (tab === "All Pricing" || record.status === tab);
  }), [records, search, category, tab]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const published = records.filter((r) => r.status === "Published").length;
  const drafts = records.filter((r) => r.status === "Draft").length;
  const scheduled = records.filter((r) => r.status === "Scheduled").length;
  const expired = records.filter((r) => r.status === "Expired").length;

  function openCreate() { setEditingId(null); setForm({ ...emptyForm, effectiveFrom: today }); setNotice(""); setModalOpen(true); }
  function openEdit(record: PricingRecord) {
    setEditingId(record.id);
    setForm({ productId: record.productId, sku: record.sku, product: record.product, category: record.category, mrp: String(record.mrp), sellingPrice: String(record.sellingPrice), taxRate: String(record.taxRate), effectiveFrom: record.effectiveFrom, effectiveTo: record.effectiveTo, status: record.status, slabs: record.slabs.length ? record.slabs.map((s) => ({ ...s })) : [{ minQty: "1", maxQty: "", price: String(record.sellingPrice) }] });
    setNotice(""); setModalOpen(true);
  }
  function selectProduct(productId: string) {
    const p = productOptions.find((item) => item.id === productId);
    if (!p) { setForm((v) => ({ ...v, productId: "", sku: "", product: "", category: "", mrp: "", taxRate: "0" })); return; }
    setForm((v) => ({
      ...v,
      productId,
      sku: p.sku,
      product: p.name,
      category: p.category,
      mrp: String(p.mrp),
      sellingPrice: String(p.sellingPrice),
      taxRate: String(p.tax),
      slabs: v.slabs.map((s, i) => i === 0 ? { ...s, price: String(p.sellingPrice) } : s),
    }));
  }
  function updateSlab(index: number, key: keyof Slab, value: string) { setForm((v) => ({ ...v, slabs: v.slabs.map((s, i) => i === index ? { ...s, [key]: value } : s) })); }
  function addSlab() { setForm((v) => ({ ...v, slabs: [...v.slabs, { minQty: "", maxQty: "", price: "" }] })); }
  function removeSlab(index: number) { setForm((v) => ({ ...v, slabs: v.slabs.length > 1 ? v.slabs.filter((_, i) => i !== index) : v.slabs })); }

  async function savePricing(status: PricingStatus = form.status) {
    if (!form.productId || !form.mrp || !form.sellingPrice || !form.effectiveFrom) { setNotice("Please select a product and complete MRP, selling price and effective from date."); return; }
    if (Number(form.mrp) < 0 || Number(form.sellingPrice) < 0 || Number(form.sellingPrice) > Number(form.mrp)) { setNotice("Enter valid prices. Selling price cannot exceed MRP."); return; }
    if (form.effectiveTo && form.effectiveTo < form.effectiveFrom) { setNotice("Effective To date cannot be earlier than Effective From date."); return; }
    if (form.slabs.some((s) => !s.minQty || !s.price || Number(s.minQty) < 1 || (s.maxQty && Number(s.maxQty) < Number(s.minQty)) || Number(s.price) < 0)) { setNotice("Please enter valid quantity ranges and unit prices for every slab."); return; }
    const sorted = [...form.slabs].sort((a, b) => Number(a.minQty) - Number(b.minQty));
    for (let i = 1; i < sorted.length; i++) { if (!sorted[i - 1].maxQty || Number(sorted[i].minQty) <= Number(sorted[i - 1].maxQty)) { setNotice("Quantity slabs must not overlap. Add a maximum quantity before the next slab."); return; } }
    const payload = { productId: form.productId, mrp: Number(form.mrp), sellingPrice: Number(form.sellingPrice), taxRate: Number(form.taxRate || 0), effectiveFrom: form.effectiveFrom, effectiveTo: form.effectiveTo || null, status, slabs: sorted.map((s) => ({ minQty: Number(s.minQty), maxQty: s.maxQty ? Number(s.maxQty) : null, price: Number(s.price) })) };
    setSaving(true); setNotice("");
    try {
      await apiRequest(editingId ? `/pricing/${editingId}` : "/pricing", { method: editingId ? "PUT" : "POST", body: JSON.stringify(payload) });
      setModalOpen(false); setImportSummary(editingId ? "Pricing record updated successfully." : "Pricing record created successfully."); await loadData();
    } catch (err) { setNotice(err instanceof Error ? err.message : "Unable to save pricing record"); }
    finally { setSaving(false); }
  }
  async function changeStatus(record: PricingRecord, status: PricingStatus) {
    setError("");
    try { await apiRequest(`/pricing/${record.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); setImportSummary(`Pricing ${record.id} status updated to ${status}.`); await loadData(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to update status"); }
  }
  async function deleteRecord(record: PricingRecord) {
    if (!window.confirm(`Delete pricing ${record.id} for ${record.sku}?`)) return;
    setError("");
    try { await apiRequest(`/pricing/${record.id}`, { method: "DELETE" }); setImportSummary(`Pricing ${record.id} deleted successfully.`); await loadData(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to delete pricing record"); }
  }
  function csvCell(value: unknown) { return `"${String(value ?? "").replace(/"/g, '""')}"`; }
  function downloadCsv(filename: string, csv: string) {
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a"); link.href = url; link.download = filename; link.click(); URL.revokeObjectURL(url);
  }
  function exportCsv() {
    const headers = ["Pricing ID", "SKU", "Product", "Category", "MRP", "Selling Price", "Tax Rate", "Effective From", "Effective To", "Status", "Quantity Slabs"];
    const rows = filtered.map((r) => [r.id, r.sku, r.product, r.category, r.mrp, r.sellingPrice, r.taxRate, r.effectiveFrom, r.effectiveTo, r.status, r.slabs.map((s) => `${s.minQty}-${s.maxQty || "+"}: ${s.price}`).join(" | ")]);
    downloadCsv("fortuna-pricing-catalogue.csv", [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n"));
  }
  async function downloadTemplate() {
    try {
      const response = await fetch(`${API}/pricing/import/template`, { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to download import template");
      const blob = await response.blob(); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "Fortuna_Pricing_Import_Template.csv"; a.click(); URL.revokeObjectURL(url);
    } catch (err) { setError(err instanceof Error ? err.message : "Template download failed"); }
  }
  async function importCsv(file?: File) {
    if (!file) return;
    setImporting(true); setImportPreview(null); setError(""); setImportSummary("");
    try {
      const formData = new FormData(); formData.append("file", file);
      const result = await apiRequest<ImportPreview>("/pricing/import/preview", { method: "POST", body: formData });
      setImportPreview(result.data); setImportSummary(`Import preview ready for ${file.name}. Review validation results before confirming.`);
    } catch (err) { setError(err instanceof Error ? err.message : "Import preview failed"); }
    finally { setImporting(false); if (fileInputRef.current) fileInputRef.current.value = ""; }
  }
  async function confirmImport() {
    if (!importPreview?.canImport || !importPreview.records?.length) return;
    setImporting(true); setError("");
    try {
      const result = await apiRequest<any>("/pricing/import/confirm", { method: "POST", body: JSON.stringify({ records: importPreview.records }) });
      setImportSummary(result.message || "Pricing import completed successfully."); setImportPreview(null); await loadData();
    } catch (err) { setError(err instanceof Error ? err.message : "Pricing import failed"); }
    finally { setImporting(false); }
  }
  function resetFilters() { setSearch(""); setCategory("All Categories"); setTab("All Pricing"); setPage(1); }

  const kpis = [
    { title: "Total Price Lists", value: records.length, description: "Pricing records created", icon: Layers3, bg: "bg-[#C8102E]" },
    { title: "Published Pricing", value: published, description: "Live on connected channel", icon: CheckCircle2, bg: "bg-[#005F99]" },
    { title: "Draft Changes", value: drafts, description: "Awaiting review or publish", icon: Edit3, bg: "bg-[#A92D45]" },
    { title: "Scheduled Pricing", value: scheduled, description: "Effective on a future date", icon: CalendarDays, bg: "bg-[#087BAA]" },
  ];
  const tabs: { label: Tab; count: number }[] = [
    { label: "All Pricing", count: records.length }, { label: "Published", count: published },
    { label: "Draft", count: drafts }, { label: "Scheduled", count: scheduled }, { label: "Expired", count: expired },
  ];

  // ==========================================================
  // 13. MAIN JSX
  // ==========================================================

  return (
    <main className="pricing-management-page space-y-4 text-[#263746]">

      {/* ------------------------------------------------------
          PAGE HEADER
      ------------------------------------------------------ */}

      <header className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <div className="text-[11px] font-medium text-[#8A5360]">
            Home › Commercial › Pricing Management
          </div>

          <h1 className="mt-1 text-xl font-bold text-[#4A1F2A]">
            Pricing Management
          </h1>

          <p className="mt-1 text-xs text-[#687987]">
            Manage product prices, quantity slabs and effective
            dates across your connected storefront.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">

          <button
            type="button"
            onClick={loadData}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#34495A] shadow-sm transition hover:border-[#005F99] hover:bg-[#F1F8FC]"
          >
            <RefreshCw size={14} />
            Refresh
          </button>

          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#34495A] shadow-sm transition hover:border-[#005F99] hover:bg-[#F1F8FC]"
          >
            <Download size={14} />
            Template
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#005F99] bg-white px-3 text-xs font-semibold text-[#005F99] shadow-sm transition hover:bg-[#F1F8FC]"
          >
            <Upload size={14} />
            Import CSV
          </button>

          <input
  ref={fileInputRef}
  type="file"
  accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  className="hidden"
  onChange={(event) =>
    importCsv(event.target.files?.[0])
  }
/>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#C8102E] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#A90D27]"
          >
            <ArrowDownToLine size={14} />
            Export CSV
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#005F99] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#004C7A]"
          >
            <CirclePlus size={15} />
            Create Pricing
          </button>

        </div>
      </header>

      {/* ------------------------------------------------------
          IMPORT MESSAGE
      ------------------------------------------------------ */}

      {(error || importSummary) && (
        <div className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${error ? "border-red-200 bg-red-50 text-red-700" : "border-[#B8D9EA] bg-[#F1F8FC] text-[#005F99]"}`}>

          <div className="min-w-0 flex-1">
            <span>{error || importSummary}</span>
            {importPreview && !error && (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span>Rows: {importPreview.totalRows} · Valid: {importPreview.validRows} · Invalid: {importPreview.invalidRows}</span>
                <button type="button" disabled={!importPreview.canImport || importing} onClick={() => void confirmImport()} className="rounded-md bg-[#005F99] px-3 py-1.5 font-semibold text-white disabled:opacity-40">{importing ? "Importing..." : "Confirm Import"}</button>
              </div>
            )}
            {importPreview?.errors?.length ? <ul className="mt-2 list-inside list-disc">{importPreview.errors.slice(0,5).map((item, index) => <li key={index}>{typeof item === "string" ? item : JSON.stringify(item)}</li>)}</ul> : null}
          </div>

          <button
            type="button"
            onClick={() => setImportSummary("")}
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>

        </div>
      )}

      {/* ------------------------------------------------------
          KPI CARDS
      ------------------------------------------------------ */}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

    {kpis.map((kpi) => (
  <div
    key={kpi.title}
    className={`pricing-kpi-card ${kpi.bg} relative overflow-hidden rounded-2xl p-5 shadow-md`}
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-semibold text-white">
          {kpi.title}
        </p>

        <h3 className="mt-2 text-4xl font-bold text-white">
          {kpi.value}
        </h3>

        <p className="mt-1 text-sm text-white/80">
          {kpi.description}
        </p>
      </div>

      <div className="rounded-xl bg-white/15 p-3">
        <kpi.icon className="h-7 w-7 text-white" />
      </div>
    </div>
  </div>
))}

      </section>

      {/* ------------------------------------------------------
          PRICING TABLE & QUICK STATS
      ------------------------------------------------------ */}

      <section className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">

        {/* ====================================================
            PRICING TABLE
        ==================================================== */}

        <div className="min-w-0 overflow-hidden rounded-xl border border-[#D7E0E8] bg-white shadow-sm">

          {/* Table Heading */}

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">

            <div>
              <h2 className="text-lg font-bold text-[#4A1F2A]">
                Product Pricing List
              </h2>

              <p className="mt-0.5 text-[11px] text-[#71808D]">
                Review current prices, draft changes and
                quantity-based pricing slabs.
              </p>
            </div>

            <span className="text-[11px] font-medium text-[#71808D]">
              {filtered.length} records found
            </span>

          </div>

          {/* Status Tabs */}

          <div className="flex flex-wrap gap-1 border-b border-[#DCE4EA] px-4 pt-1">

            {tabs.map((item) => {
              const selected = tab === item.label;

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setTab(item.label);
                    setPage(1);
                  }}
                  className={`rounded-t-lg border px-3 py-2.5 text-xs font-bold transition-all ${
                    selected
                      ? "border-[#C8102E] bg-[#C8102E] text-white shadow-sm"
                      : "border-transparent bg-white text-[#68434C] hover:border-[#F0C3CC] hover:bg-[#FFF1F3] hover:text-[#C8102E]"
                  }`}
                >
                  {item.label}

                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-[10px] ${
                      selected
                        ? "bg-white/20 text-white"
                        : "bg-[#EEF2F5] text-[#647482]"
                    }`}
                  >
                    {item.count}
                  </span>

                </button>
              );
            })}

          </div>

          {/* Search & Filters */}

          <div className="grid grid-cols-1 gap-2 border-b border-[#E3E9EE] bg-[#FAFBFC] p-3 md:grid-cols-[minmax(180px,1fr)_180px_auto]">

            <div className="relative">

              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8795A1]"
              />

              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search pricing ID, SKU or product..."
                className={`${field} pl-9`}
              />

            </div>

            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className={field}
            >
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-[#C8102E] bg-white px-3 text-xs font-semibold text-[#C8102E] transition hover:bg-[#FFF1F3]"
            >
              <SlidersHorizontal size={14} />
              Reset Filters
            </button>

          </div>

          {/* Pricing Records */}

          <div className="overflow-x-auto">

            <table className="w-full min-w-[1050px] border-collapse text-left">

              <thead className="bg-[#C8102E] text-white">

                <tr>
                  {[
                    "Pricing ID",
                    "SKU / Product",
                    "Category",
                    "MRP",
                    "Selling Price",
                    "Qty. Slabs",
                    "Effective Period",
                    "Status",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-3 py-3 text-[10px] font-bold uppercase tracking-wide"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>

              </thead>

              <tbody className="divide-y divide-[#E5EBF0]">

                {loading ? (
                  <tr><td colSpan={9} className="px-4 py-14 text-center text-xs text-[#71808D]">Loading pricing records...</td></tr>
                ) : visible.length === 0 ? (

                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-14 text-center"
                    >
                      <IndianRupee
                        size={30}
                        className="mx-auto mb-3 text-[#A8B4BE]"
                      />

                      <p className="text-sm font-semibold text-[#4A1F2A]">
                        No pricing records found
                      </p>

                      <p className="mt-1 text-[11px] text-[#7B8995]">
                        Try changing filters or create your
                        first pricing record.
                      </p>
                    </td>
                  </tr>

                ) : (

                  visible.map((record) => (

                    <tr
                      key={record.id}
                      className="transition-colors hover:bg-[#FFF8F9]"
                    >

                      <td className="whitespace-nowrap px-3 py-4 text-xs font-bold text-[#005F99]">
                        {record.id}
                      </td>

                      <td className="px-3 py-4">

                        <p className="whitespace-nowrap text-xs font-bold text-[#3F2931]">
                          {record.sku}
                        </p>

                        <p className="mt-0.5 text-[11px] text-[#71808D]">
                          {record.product}
                        </p>

                      </td>

                      <td className="px-3 py-4 text-xs text-[#526575]">
                        {record.category}
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-xs text-[#526575]">
                        {money(record.mrp)}
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-xs font-bold text-[#3F2931]">

                        {money(record.sellingPrice)}

                        <p className="mt-0.5 text-[10px] font-normal text-[#71808D]">
                          GST {record.taxRate}%
                        </p>

                      </td>

                      <td className="px-3 py-4 text-xs text-[#526575]">
                        {record.slabs.length} slabs
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-[11px] text-[#526575]">

                        {record.effectiveFrom}

                        <p className="mt-0.5 text-[10px] text-[#8795A1]">
                          to {record.effectiveTo || "No end date"}
                        </p>

                      </td>

                      <td className="px-3 py-4">

                        <span
                          className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            record.status === "Published"
                              ? "bg-[#E4F7EC] text-[#16834A]"
                              : record.status === "Draft"
                                ? "bg-[#FFF4DF] text-[#A56A00]"
                                : record.status === "Scheduled"
                                  ? "bg-[#E5F3FA] text-[#005F99]"
                                  : "bg-[#F1F3F5] text-[#647482]"
                          }`}
                        >
                          {record.status}
                        </span>

                      </td>

                      <td className="px-3 py-4">

                        <div className="flex items-center gap-2">

                          <button
                            type="button"
                            title="Edit pricing"
                            onClick={() => openEdit(record)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#005F99] hover:text-[#C8102E]"
                          >
                            <Edit3 size={13} />
                            Edit
                          </button>

                          {record.status !== "Published" && (
                            <button
                              type="button"
                              onClick={() =>
                                changeStatus(record, "Published")
                              }
                              className="text-xs font-bold text-[#16834A] hover:text-[#005F99]"
                            >
                              Publish
                            </button>
                          )}

                          <button
                            type="button"
                            title="Delete pricing"
                            onClick={() => deleteRecord(record)}
                            className="inline-flex items-center text-[#C8102E] hover:text-[#970C23]"
                          >
                            <Trash2 size={13} />
                          </button>

                        </div>

                      </td>

                    </tr>

                  ))

                )}

              </tbody>

            </table>

          </div>

          {/* Pagination */}

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E9EE] px-4 py-3">

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#71808D]">

              <span>Rows per page</span>

              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                className="h-8 rounded-md border border-[#CBD5E1] bg-white px-2 text-xs"
              >
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>

              <span>
                Showing{" "}
                {filtered.length
                  ? (page - 1) * pageSize + 1
                  : 0}
                –{Math.min(page * pageSize, filtered.length)} of{" "}
                {filtered.length}
              </span>

            </div>

            <div className="flex items-center gap-2">

              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setPage((current) =>
                    Math.max(1, current - 1)
                  )
                }
                className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-[11px] font-semibold hover:border-[#005F99] disabled:opacity-40"
              >
                Previous
              </button>

              <span className="whitespace-nowrap text-[11px] font-semibold text-[#526575]">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((current) =>
                    Math.min(totalPages, current + 1)
                  )
                }
                className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-[11px] font-semibold hover:border-[#005F99] disabled:opacity-40"
              >
                Next
              </button>

            </div>

          </footer>

        </div>

        {/* ====================================================
            QUICK STATS SIDEBAR
        ==================================================== */}

        <aside className="rounded-xl border border-[#D7E0E8] bg-white p-4 shadow-sm">

          <div className="mb-4 flex items-center justify-between">

            <h3 className="text-sm font-bold text-[#4A1F2A]">
              Pricing Quick Stats
            </h3>

            <span className="h-2 w-2 rounded-full bg-[#C8102E]" />

          </div>

          <div className="space-y-3">

            {[
              {
                label: "Total price records",
                value: records.length,
                cls: "bg-[#EAF0F4] text-[#3F2931]",
              },
              {
                label: "Published records",
                value: published,
                cls: "bg-[#DDF7E8] text-[#16834A]",
              },
              {
                label: "Draft changes",
                value: drafts,
                cls: "bg-[#FFF4DF] text-[#A56A00]",
              },
              {
                label: "Scheduled records",
                value: scheduled,
                cls: "bg-[#E5F3FA] text-[#005F99]",
              },
            ].map((item) => (

              <div
                key={item.label}
                className="flex items-center justify-between gap-2"
              >

                <span className="text-xs text-[#68434C]">
                  {item.label}
                </span>

                <span
                  className={`min-w-8 rounded-full px-2.5 py-1 text-center text-[11px] font-bold ${item.cls}`}
                >
                  {item.value}
                </span>

              </div>

            ))}

          </div>

          <div className="my-4 border-t border-[#E3E9EE]" />

          {/* Published Share */}

          <div className="space-y-2">

            <div className="flex items-center justify-between text-xs">

              <span className="text-[#68434C]">
                Published share
              </span>

              <strong className="text-[#16834A]">
                {records.length
                  ? Math.round(
                      (published / records.length) * 100
                    )
                  : 0}
                %
              </strong>

            </div>

            <div className="h-2 overflow-hidden rounded-full bg-[#EEF2F5]">

              <div
                className="h-full rounded-full bg-[#16834A] transition-all"
                style={{
                  width: `${
                    records.length
                      ? (published / records.length) * 100
                      : 0
                  }%`,
                }}
              />

            </div>

          </div>

          {/* Tips */}

          <div className="mt-4 rounded-lg border border-[#D9E5ED] bg-[#F2F7FA] p-3 text-[11px] leading-5 text-[#536B7B]">

            <strong className="text-[#005F99]">
              Tip:
            </strong>{" "}
            Use quantity slabs to define volume-based rates for
            distributors and bulk buyers.

          </div>

          <div className="mt-2 rounded-lg border border-[#F0D4DA] bg-[#FFF6F7] p-3 text-[11px] leading-5 text-[#74404B]">

            <strong className="text-[#C8102E]">
              Publishing:
            </strong>{" "}
            Only published pricing should be exposed to the
            public storefront. Draft and scheduled changes
            remain internal.

          </div>

          <div className="mt-4 flex items-center gap-2 text-[10px] text-[#8795A1]">

            <History size={13} />

            Price history and audit trail will connect to backend.

          </div>

        </aside>

      </section>

      {/* ======================================================
          CREATE / EDIT PRICING MODAL
      ====================================================== */}

      {modalOpen && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B3A]/55 p-3 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="pricing-modal-title"
            className="max-h-[94vh] w-full max-w-4xl overflow-hidden rounded-xl border border-[#D7E0E8] bg-white shadow-2xl"
          >

            {/* Modal Header */}

            <header className="flex items-center justify-between border-b border-[#E3E9EE] bg-[#FFF8F9] px-5 py-4">

              <div>

                <h2
                  id="pricing-modal-title"
                  className="text-base font-bold text-[#4A1F2A]"
                >
                  {editingId ? "Edit Pricing" : "Create Pricing"}
                </h2>

                <p className="mt-1 text-[11px] text-[#71808D]">
                  Configure product price, tax, validity and
                  quantity-based rates.
                </p>

              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-2 text-[#687987] hover:bg-[#FCE8EC] hover:text-[#C8102E]"
                aria-label="Close"
              >
                <X size={18} />
              </button>

            </header>

            {/* Modal Body */}

            <div className="max-h-[calc(94vh-132px)] space-y-5 overflow-y-auto p-5">

              {/* Validation Message */}

              {notice && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {notice}
                </div>
              )}

              {/* Product Information */}

              <section className="rounded-lg border border-[#E3E9EE] bg-[#FAFBFC] p-4">

                <div className="mb-3 flex items-center gap-2">

                  <Package
                    size={16}
                    className="text-[#005F99]"
                  />

                  <h3 className="text-xs font-bold text-[#4A1F2A]">
                    Product Information
                  </h3>

                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                  {!editingId ? (

                    <label className="block text-xs font-semibold text-[#526575] sm:col-span-2">

                      Select Product *

                      <select
                        value={form.productId}
                        onChange={(event) =>
                          selectProduct(event.target.value)
                        }
                        className={`${field} mt-1`}
                      >

                        <option value="">
                          Choose a product from catalogue
                        </option>

                        {productOptions.map((product) => (
                          <option
                            key={product.id}
                            value={product.id}
                          >
                            {product.sku} — {product.name}
                          </option>
                        ))}

                      </select>

                    </label>

                  ) : (

                    <>
                      <label className="block text-xs font-semibold text-[#526575]">

                        SKU

                        <input
                          value={form.sku}
                          readOnly
                          className={`${field} mt-1 bg-[#F4F6F8]`}
                        />

                      </label>

                      <label className="block text-xs font-semibold text-[#526575]">

                        Product Name

                        <input
                          value={form.product}
                          readOnly
                          className={`${field} mt-1 bg-[#F4F6F8]`}
                        />

                      </label>
                    </>

                  )}

                  <label className="block text-xs font-semibold text-[#526575]">

                    Category

                    <input
                      value={form.category}
                      readOnly
                      className={`${field} mt-1 bg-[#F4F6F8]`}
                    />

                  </label>

                </div>

              </section>

              {/* Price Configuration */}

              <section>

                <div className="mb-3 flex items-center gap-2">

                  <IndianRupee
                    size={16}
                    className="text-[#C8102E]"
                  />

                  <h3 className="text-xs font-bold text-[#4A1F2A]">
                    Price Configuration
                  </h3>

                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

                  <label className="block text-xs font-semibold text-[#526575]">

                    MRP (₹) *

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.mrp}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          mrp: event.target.value,
                        }))
                      }
                      className={`${field} mt-1`}
                    />

                  </label>

                  <label className="block text-xs font-semibold text-[#526575]">

                    Selling Price (₹) *

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.sellingPrice}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          sellingPrice: event.target.value,
                          slabs: current.slabs.map(
                            (slab, index) =>
                              index === 0
                                ? {
                                    ...slab,
                                    price: event.target.value,
                                  }
                                : slab
                          ),
                        }))
                      }
                      className={`${field} mt-1`}
                    />

                  </label>

                  <label className="block text-xs font-semibold text-[#526575]">

                    GST / Tax (%)

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.taxRate}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          taxRate: event.target.value,
                        }))
                      }
                      className={`${field} mt-1`}
                    />

                  </label>

                  <div className="rounded-md border border-[#F0D4DA] bg-[#FFF6F7] px-3 py-2">

                    <p className="text-[10px] font-semibold text-[#A90D27]">
                      Price incl. GST
                    </p>

                    <p className="mt-1 text-base font-bold text-[#C8102E]">
                      {money(
                        Number(form.sellingPrice || 0) *
                          (1 + Number(form.taxRate || 0) / 100)
                      )}
                    </p>

                  </div>

                </div>

              </section>

              {/* Quantity Slabs */}

              <section className="rounded-lg border border-[#E3E9EE] p-4">

                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

                  <div className="flex items-center gap-2">

                    <Layers3
                      size={16}
                      className="text-[#005F99]"
                    />

                    <h3 className="text-xs font-bold text-[#4A1F2A]">
                      Quantity-Based Pricing Slabs
                    </h3>

                  </div>

                  <button
                    type="button"
                    onClick={addSlab}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-[#005F99] bg-white px-3 text-[11px] font-semibold text-[#005F99] hover:bg-[#F1F8FC]"
                  >
                    <CirclePlus size={13} />
                    Add Slab
                  </button>

                </div>

                <p className="mb-3 text-[11px] text-[#71808D]">
                  Set different unit prices for bulk quantities.
                  Leave maximum quantity blank for an open-ended slab.
                </p>

                <div className="space-y-2">

                  {form.slabs.map((slab, index) => (

                    <div
                      key={index}
                      className="grid grid-cols-1 items-end gap-2 rounded-md bg-[#FAFBFC] p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
                    >

                      <label className="block text-[11px] font-semibold text-[#526575]">

                        Minimum Qty *

                        <input
                          type="number"
                          min="1"
                          value={slab.minQty}
                          onChange={(event) =>
                            updateSlab(
                              index,
                              "minQty",
                              event.target.value
                            )
                          }
                          className={`${field} mt-1`}
                        />

                      </label>

                      <label className="block text-[11px] font-semibold text-[#526575]">

                        Maximum Qty

                        <input
                          type="number"
                          min="1"
                          value={slab.maxQty}
                          onChange={(event) =>
                            updateSlab(
                              index,
                              "maxQty",
                              event.target.value
                            )
                          }
                          placeholder="No limit"
                          className={`${field} mt-1`}
                        />

                      </label>

                      <label className="block text-[11px] font-semibold text-[#526575]">

                        Unit Price (₹) *

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={slab.price}
                          onChange={(event) =>
                            updateSlab(
                              index,
                              "price",
                              event.target.value
                            )
                          }
                          className={`${field} mt-1`}
                        />

                      </label>

                      <button
                        type="button"
                        onClick={() => removeSlab(index)}
                        disabled={form.slabs.length === 1}
                        className="inline-flex h-9 items-center justify-center rounded-md border border-[#F0C3CC] px-3 text-[#C8102E] hover:bg-[#FFF1F3] disabled:opacity-40"
                        title="Remove slab"
                      >
                        <Trash2 size={14} />
                      </button>

                    </div>

                  ))}

                </div>

              </section>

              {/* Validity & Publishing */}

              <section>

                <div className="mb-3 flex items-center gap-2">

                  <CalendarDays
                    size={16}
                    className="text-[#005F99]"
                  />

                  <h3 className="text-xs font-bold text-[#4A1F2A]">
                    Validity & Publishing
                  </h3>

                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                  <label className="block text-xs font-semibold text-[#526575]">

                    Effective From *

                    <input
                      type="date"
                      value={form.effectiveFrom}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          effectiveFrom: event.target.value,
                        }))
                      }
                      className={`${field} mt-1`}
                    />

                  </label>

                  <label className="block text-xs font-semibold text-[#526575]">

                    Effective To

                    <input
                      type="date"
                      min={form.effectiveFrom}
                      value={form.effectiveTo}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          effectiveTo: event.target.value,
                        }))
                      }
                      className={`${field} mt-1`}
                    />

                  </label>

                  <label className="block text-xs font-semibold text-[#526575]">

                    Status

                    <select
                      value={form.status}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          status: event.target.value as PricingStatus,
                        }))
                      }
                      className={`${field} mt-1`}
                    >
                      <option>Draft</option>
                      <option>Scheduled</option>
                      <option>Published</option>
                    </select>

                  </label>

                </div>

              </section>

            </div>

            {/* Modal Footer */}

            <footer className="flex flex-wrap justify-end gap-2 border-t border-[#E3E9EE] bg-[#FAFBFC] px-5 py-3">

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-md border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#526575] hover:bg-[#F1F5F8]"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void savePricing("Draft")}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-[#005F99] bg-white px-4 text-xs font-semibold text-[#005F99] hover:bg-[#F1F8FC]"
              >
                <Save size={14} />
                Save Draft
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void savePricing(
                    form.status === "Draft"
                      ? "Published"
                      : form.status
                  )
                }
                className="inline-flex h-9 items-center gap-2 rounded-md bg-[#C8102E] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#A90D27]"
              >
                <CheckCircle2 size={14} />
                Save Pricing
              </button>

            </footer>

          </section>

        </div>

      )}

    </main>
  );
}