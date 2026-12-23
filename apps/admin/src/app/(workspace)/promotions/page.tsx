"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  X,
  Tag,
  TrendingUp,
  CalendarDays,
  Gift,
  Package,
  ChevronLeft,
  ChevronRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Pause,
  Play,
} from "lucide-react";

// Keep this import consistent with the existing Pricing page.


type PromotionType = "PERCENTAGE" | "FIXED" | "BUY_X_GET_Y" | "COMBO";


type ApiEnvelope<T> = {
  data?: T;
  meta?: { [key: string]: unknown };
  message?: string;
};

const API = "/api/backend";

function unwrap<T>(json: ApiEnvelope<T> | T): T {
  if (json && typeof json === "object" && "data" in json) {
    return (json as ApiEnvelope<T>).data as T;
  }
  return json as T;
}

async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<{ data: T; meta?: ApiEnvelope<T>["meta"]; message?: string }> {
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

  const contentType = response.headers.get("content-type") ?? "";

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    if (contentType.includes("application/json")) {
      const body = await response.json().catch(() => null);
      message = body?.message ?? body?.error ?? message;
    } else {
      message = (await response.text().catch(() => "")) || message;
    }

    throw new Error(message);
  }

  if (contentType.includes("application/json")) {
    const json = await response.json() as ApiEnvelope<T>;
    return {
      data: unwrap(json),
      meta: json?.meta,
      message: json?.message,
    };
  }

  return { data: (await response.blob()) as T };
}

type PromotionStatus = "Draft" | "Scheduled" | "Active" | "Expired" | "Paused";

type Product = {
  id: string;
  sku: string;
  name: string;
  sellingPrice?: number;
};

type Promotion = {
  id: string;
  promotionCode: string;
  name: string;
  description?: string;
  promotionType: PromotionType;
  discountValue?: number;
  maxDiscount?: number;
  minOrderValue: number;
  buyQuantity?: number;
  getQuantity?: number;
  usageLimit?: number;
  perCustomerLimit?: number;
  startDate: string;
  endDate: string;
  status: PromotionStatus;
  priority: number;
  isStackable: boolean;
  productCount?: number;
  usageCount?: number;
  products?: Product[];
};

type PromotionForm = {
  name: string;
  description: string;
  promotionType: PromotionType;
  discountValue: string;
  maxDiscount: string;
  minOrderValue: string;
  buyQuantity: string;
  getQuantity: string;
  usageLimit: string;
  perCustomerLimit: string;
  startDate: string;
  endDate: string;
  status: PromotionStatus;
  priority: string;
  isStackable: boolean;
  productIds: string[];
};

const initialForm: PromotionForm = {
  name: "",
  description: "",
  promotionType: "PERCENTAGE",
  discountValue: "10",
  maxDiscount: "",
  minOrderValue: "0",
  buyQuantity: "1",
  getQuantity: "1",
  usageLimit: "",
  perCustomerLimit: "",
  startDate: "",
  endDate: "",
  status: "Draft",
  priority: "0",
  isStackable: false,
  productIds: [],
};

const typeLabels: Record<PromotionType, string> = {
  PERCENTAGE: "Percentage Discount",
  FIXED: "Fixed Discount",
  BUY_X_GET_Y: "Buy X Get Y",
  COMBO: "Combo Offer",
};

const statusStyles: Record<PromotionStatus, string> = {
  Draft: "bg-slate-100 text-slate-700",
  Scheduled: "bg-blue-50 text-blue-700",
  Active: "bg-emerald-50 text-emerald-700",
  Expired: "bg-orange-50 text-orange-700",
  Paused: "bg-amber-50 text-amber-700",
};

function formatMoney(value?: number | string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}





function dateInput(value?: string) {
  if (!value) return "";
  return value.slice(0, 10);
}


const promotionStyles = {
  card: "rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:shadow-md",
  section: "rounded-xl border border-slate-200 bg-white p-4",
  label: "text-xs font-semibold uppercase tracking-wide text-slate-500",
  value: "mt-1.5 text-sm font-medium text-slate-800",
  input: "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10",
  primaryButton: "inline-flex items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A50D25]",
  secondaryButton: "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50",
  divider: "border-t border-slate-200",
};



export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);

  const [modal, setModal] = useState<"create" | "edit" | "view" | "delete" | null>(null);
  const [selected, setSelected] = useState<Promotion | null>(null);
  const [form, setForm] = useState<PromotionForm>(initialForm);
  const [productSearch, setProductSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const totalPages = Math.max(1, Math.ceil(total / limit));

    
const loadData = useCallback(async () => {
  setLoading(true);
  setError("");

  try {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search: search.trim(),
    });

    // Send filters only when the user selects a specific value.
    if (statusFilter !== "All") {
      query.set("status", statusFilter);
    }

    if (typeFilter !== "All") {
      query.set("promotionType", typeFilter);
    }

    const [listResult, statsResult] = await Promise.all([
      apiRequest<any>(`/promotions?${query.toString()}`),
      apiRequest<any>("/promotions/stats"),
    ]);

    // apiRequest already unwraps the API's outer data envelope.
    const listData = listResult.data;

    const rows = Array.isArray(listData)
      ? listData
      : Array.isArray(listData?.rows)
        ? listData.rows
        : Array.isArray(listData?.promotions)
          ? listData.promotions
          : [];

    const pagination = listResult.meta ?? {};

    setPromotions(rows);
    setTotal(
      Number(
        pagination.total ??
        listData?.total ??
        rows.length
      )
    );

    setStats(statsResult.data ?? {});
  } catch (err) {
    console.error("Promotions list loading failed:", err);
    setPromotions([]);
    setTotal(0);
    setError(
      err instanceof Error
        ? err.message
        : "Unable to load promotions."
    );
  } finally {
    setLoading(false);
  }
}, [page, limit, search, statusFilter, typeFilter]);


  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 250);

    return () => clearTimeout(timer);
  }, [loadData]);

  
const loadProducts = useCallback(async (term = "") => {
  try {
    const query = new URLSearchParams({
      search: term,
      limit: "100",
    });

    const result = await apiRequest<any>(
      `/promotions/products?${query.toString()}`
    );

    const responseData = result?.data ?? result;

    const productsData = Array.isArray(responseData)
      ? responseData
      : Array.isArray(responseData?.data)
        ? responseData.data
        : Array.isArray(responseData?.rows)
          ? responseData.rows
          : Array.isArray(responseData?.products)
            ? responseData.products
            : [];

    setProducts(productsData);
  } catch (err) {
    console.error("Promotion product lookup failed:", err);
    setProducts([]);
  }
}, []);


  useEffect(() => {
    if (modal === "create" || modal === "edit") {
      void loadProducts(productSearch);
    }
  }, [modal, productSearch, loadProducts]);

  const updateForm = (key: keyof PromotionForm, value: any) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setSelected(null);
    setForm({
      ...initialForm,
      startDate: new Date().toISOString().slice(0, 16),
      endDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
    });
    setError("");
    setModal("create");
  };

  const openEdit = (promotion: Promotion) => {
    setSelected(promotion);
    setForm({
      name: promotion.name ?? "",
      description: promotion.description ?? "",
      promotionType: promotion.promotionType,
      discountValue: String(promotion.discountValue ?? ""),
      maxDiscount: String(promotion.maxDiscount ?? ""),
      minOrderValue: String(promotion.minOrderValue ?? 0),
      buyQuantity: String(promotion.buyQuantity ?? 1),
      getQuantity: String(promotion.getQuantity ?? 1),
      usageLimit: String(promotion.usageLimit ?? ""),
      perCustomerLimit: String(promotion.perCustomerLimit ?? ""),
      startDate: dateInput(promotion.startDate) + "T00:00",
      endDate: dateInput(promotion.endDate) + "T23:59",
      status: promotion.status,
      priority: String(promotion.priority ?? 0),
      isStackable: Boolean(promotion.isStackable),
      productIds: (promotion.products ?? []).map((product) => product.id),
    });
    setError("");
    setModal("edit");
  };

  const openView = async (promotion: Promotion) => {
    setError("");
    try {
      const result = await apiRequest<any>(`/promotions/${promotion.id}`);
      const data = unwrap<Promotion>(result);
      setSelected(data);
    } catch {
      setSelected(promotion);
    }
    setModal("view");
  };

  const toggleProduct = (productId: string) => {
    setForm((current) => ({
      ...current,
      productIds: current.productIds.includes(productId)
        ? current.productIds.filter((id) => id !== productId)
        : [...current.productIds, productId],
    }));
  };

  const validateForm = () => {
    if (!form.name.trim()) return "Promotion name is required.";
    if (!form.startDate || !form.endDate) return "Start and end dates are required.";
    if (new Date(form.endDate) <= new Date(form.startDate)) {
      return "End date must be after start date.";
    }

    if (form.promotionType === "PERCENTAGE") {
      const value = Number(form.discountValue);
      if (!value || value <= 0 || value > 100) {
        return "Percentage discount must be between 0 and 100.";
      }
    }

    if (form.promotionType === "FIXED" && Number(form.discountValue) <= 0) {
      return "Fixed discount must be greater than zero.";
    }

    if (form.promotionType === "BUY_X_GET_Y") {
      if (Number(form.buyQuantity) < 1 || Number(form.getQuantity) < 1) {
        return "Buy quantity and get quantity must be at least 1.";
      }
    }

    if (!form.productIds.length) return "Select at least one product.";
    return "";
  };

  const savePromotion = async () => {
    const validation = validateForm();
    if (validation) {
      setError(validation);
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      promotionType: form.promotionType,
      discountValue: form.promotionType === "BUY_X_GET_Y" || form.promotionType === "COMBO"
        ? null : Number(form.discountValue),
      maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
      minOrderValue: Number(form.minOrderValue || 0),
      buyQuantity: form.promotionType === "BUY_X_GET_Y" ? Number(form.buyQuantity) : null,
      getQuantity: form.promotionType === "BUY_X_GET_Y" ? Number(form.getQuantity) : null,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      perCustomerLimit: form.perCustomerLimit ? Number(form.perCustomerLimit) : null,
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
      status: form.status,
      priority: Number(form.priority || 0),
      isStackable: form.isStackable,
      productIds: form.productIds,
    };

    try {
      if (modal === "edit" && selected) {
        await apiRequest(`/promotions/${selected.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setNotice("Promotion updated successfully.");
      } else {
        await apiRequest("/promotions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setNotice("Promotion created successfully.");
      }

      setModal(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save promotion.");
    } finally {
      setSaving(false);
    }
  };

  const deletePromotion = async () => {
    if (!selected) return;
    setSaving(true);
    setError("");

    try {
      await apiRequest(`/promotions/${selected.id}`, { method: "DELETE" });
      setNotice("Promotion deleted successfully.");
      setModal(null);
      setSelected(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete promotion.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (promotion: Promotion, status: PromotionStatus) => {
    setError("");
    try {
      await apiRequest(`/promotions/${promotion.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setNotice(`Promotion status changed to ${status}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.");
    }
  };

  const statCards = [
    {
      label: "Total Promotions",
      value: stats.totalPromotions ?? total,
      icon: Tag,
      iconClass: "bg-blue-50 text-blue-600",
    },
    {
      label: "Active Promotions",
      value: stats.activePromotions ?? 0,
      icon: TrendingUp,
      iconClass: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Scheduled",
      value: stats.scheduledPromotions ?? 0,
      icon: CalendarDays,
      iconClass: "bg-violet-50 text-violet-600",
    },
    {
      label: "Total Redemptions",
      value: stats.totalRedemptions ?? 0,
      icon: Gift,
      iconClass: "bg-orange-50 text-orange-600",
    },
  ];

  


  const selectedProducts = useMemo(
    () => products.filter((product) => form.productIds.includes(product.id)),
    [products, form.productIds]
  );

  return (
    <div className="promotions-offers-page min-h-screen space-y-6 bg-slate-50/50 p-4 md:p-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Commercial</span>
            <span>/</span>
            <span className="text-slate-700">Promotions & Offers</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Promotions & Offers
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, manage and track product promotions across your catalog.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void loadData()}
            className={promotionStyles.secondaryButton}
          >
            <RefreshCw size={16} /> Refresh
          </button>
          <button
            onClick={openCreate}
            className={promotionStyles.primaryButton}
          >
            <Plus size={17} /> Create Promotion
          </button>
        </div>
      </div>

      {/* NOTICES */}
      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span className="flex items-center gap-2"><CheckCircle2 size={17} />{notice}</span>
          <button onClick={() => setNotice("")}><X size={16} /></button>
        </div>
      )}

      {error && !modal && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={17} /> {error}
        </div>
      )}

      {/* KPI CARDS */}
      <div className="promotion-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`${promotionStyles.card} p-5`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={promotionStyles.label}>{card.label}</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {Number(card.value).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className={`rounded-xl p-3 ${card.iconClass}`}>
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

        {/* PROMOTION LIST + RIGHT QUICK STATS */}
<div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">

  {/* LEFT: PROMOTION LIST */}
  <div className="min-w-0">

   

      {/* TABLE PANEL */}
      <div className={`${promotionStyles.card} overflow-hidden`}>
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Promotion List</h2>
            <p className="mt-1 text-xs text-slate-500">
              Manage your campaigns and discount offers.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            
           
<div className="relative">
  <Search
    size={16}
    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
  />
  <input
    value={search}
    onChange={(e) => {
      setSearch(e.target.value);
      setPage(1);
    }}
    placeholder="Search promotions..."
    className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#005F99] sm:w-56"
  />
</div>



            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className={`${promotionStyles.input} sm:w-auto`}
            >
              {["All", "Draft", "Scheduled", "Active", "Paused", "Expired"].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
              className={`${promotionStyles.input} sm:w-auto`}
            >
              <option value="All">All Types</option>
              {Object.entries(typeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Promotion</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Products</th>
                <th className="px-5 py-3 font-semibold">Validity</th>
                <th className="px-5 py-3 font-semibold">Usage</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="py-16 text-center text-slate-500">
                  <Loader2 className="mx-auto mb-2 animate-spin" size={22} />
                  Loading promotions...
                </td></tr>
              ) : promotions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                      <Tag size={23} />
                    </div>
                    <p className="mt-3 font-semibold text-slate-800">No promotions found</p>
                    <p className="mt-1 text-sm text-slate-500">
                      Create your first promotion to get started.
                    </p>
                    <button onClick={openCreate} className="mt-4 rounded-lg bg-[#C8102E] px-4 py-2 text-sm font-semibold text-white">
                      <Plus className="mr-1 inline" size={15} /> Create Promotion
                    </button>
                  </td>
                </tr>
              ) : promotions.map((promotion) => (
                <tr key={promotion.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{promotion.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{promotion.promotionCode}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className="font-medium text-slate-700">
                      {typeLabels[promotion.promotionType] ?? promotion.promotionType}
                    </span>
                    {promotion.discountValue != null && (
                      <p className="mt-1 text-xs text-slate-500">
                        {promotion.promotionType === "PERCENTAGE"
                          ? `${promotion.discountValue}% off`
                          : formatMoney(promotion.discountValue) + " off"}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <Package size={15} className="text-slate-400" />
                      {promotion.productCount ?? 0} products
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600">
                    <p>{formatDate(promotion.startDate)}</p>
                    <p className="mt-1 text-slate-400">to {formatDate(promotion.endDate)}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-700">
                    {Number(promotion.usageCount ?? 0).toLocaleString("en-IN")}
                    {promotion.usageLimit ? ` / ${promotion.usageLimit}` : ""}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[promotion.status]}`}>
                      {promotion.status}
                    </span>
                  </td>
                  

<td className="px-5 py-4">
  <div className="flex items-center justify-end gap-1">

    {/* VIEW */}
    <button
      type="button"
      title="View"
      onClick={() => void openView(promotion)}
      className="rounded-lg p-2 transition-colors hover:bg-blue-50"
    >
      <Eye size={16} color="#005F99" strokeWidth={2} />
    </button>

    {/* EDIT */}
    <button
      type="button"
      title="Edit"
      onClick={() => openEdit(promotion)}
      className="rounded-lg p-2 transition-colors hover:bg-emerald-50"
    >
      <Pencil size={16} color="#16804A" strokeWidth={2} />
    </button>

    {/* PAUSE / ACTIVATE */}
    {promotion.status === "Active" ? (
      <button
        type="button"
        title="Pause"
        onClick={() => void changeStatus(promotion, "Paused")}
        className="rounded-lg p-2 transition-colors hover:bg-amber-50"
      >
        <Pause size={16} color="#D97706" strokeWidth={2} />
      </button>
    ) : promotion.status === "Paused" ? (
      <button
        type="button"
        title="Activate"
        onClick={() => void changeStatus(promotion, "Active")}
        className="rounded-lg p-2 transition-colors hover:bg-emerald-50"
      >
        <Play size={16} color="#16804A" strokeWidth={2} />
      </button>
    ) : null}

    {/* DELETE */}
    <button
      type="button"
      title="Delete"
      onClick={() => {
        setSelected(promotion);
        setError("");
        setModal("delete");
      }}
      className="rounded-lg p-2 transition-colors hover:bg-red-50"
    >
      <Trash2 size={16} color="#C8102E" strokeWidth={2} />
    </button>

  </div>
</td>


                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-500 sm:flex-row">
          <span>
            Showing {promotions.length ? (page - 1) * limit + 1 : 0}
            {" "}to {Math.min(page * limit, total)} of {total} promotions
          </span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40">
              <ChevronLeft size={16} />
            </button>
            <span className="px-2">Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>


  </div>

    {/* RIGHT: QUICK STATS */}
    <aside className="promotion-quick-stats sticky top-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-[#4A1F2A]">
            Quick Stats
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Promotion performance overview
          </p>
        </div>
        <Tag size={19} className="text-[#C8102E]" />
      </div>

      <div className="space-y-4">

        <div className="flex items-center justify-between">
          <span className="text-sm text-[#7C2D12]">Total Promotions</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold text-[#4A1F2A]">
            {Number(stats.totalPromotions ?? total).toLocaleString("en-IN")}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-[#7C2D12]">Active Promotions</span>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700">
            {Number(stats.activePromotions ?? 0).toLocaleString("en-IN")}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-[#7C2D12]">Scheduled Promotions</span>
          <span className="rounded-full bg-violet-50 px-3 py-1 text-sm font-bold text-violet-700">
            {Number(stats.scheduledPromotions ?? 0).toLocaleString("en-IN")}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-[#7C2D12]">Total Redemptions</span>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-[#005F99]">
            {Number(stats.totalRedemptions ?? 0).toLocaleString("en-IN")}
          </span>
        </div>

      </div>

      <div className="my-5 border-t border-slate-200" />

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium text-[#7C2D12]">
            Active Ratio
          </span>
          <span className="text-sm font-bold text-emerald-700">
            {Number(stats.totalPromotions ?? total) > 0
              ? Math.round(
                  (Number(stats.activePromotions ?? 0) /
                    Number(stats.totalPromotions ?? total)) * 100
                )
              : 0}%
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{
              width: `${
                Number(stats.totalPromotions ?? total) > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (Number(stats.activePromotions ?? 0) /
                          Number(stats.totalPromotions ?? total)) * 100
                      )
                    )
                  : 0
              }%`,
            }}
          />
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 p-3">
        <p className="text-xs leading-5 text-[#005F99]">
          <strong>Tip:</strong> Monitor active promotions, scheduled offers
          and redemptions to track campaign performance.
        </p>
      </div>

    </aside>

  </div>

      {/* CREATE / EDIT MODAL */}
      {(modal === "create" || modal === "edit") && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[2px]">
          <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/70 bg-white shadow-[0_25px_80px_rgba(45,25,45,0.25)]">
            <div className="promotion-modal-header flex items-center justify-between border-b border-white/20 bg-gradient-to-r from-[#C8102E] via-[#9E1738] to-[#005F99] px-6 py-5">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white">
                  {modal === "edit" ? "Edit Promotion" : "Create Promotion"}
                </h2>
                <p className="mt-1 text-sm text-white/85">
                  Configure offer details, validity and eligible products.
                </p>
              </div>
              <button onClick={() => setModal(null)} className="rounded-lg p-2 text-white/90 transition hover:bg-white/15 hover:text-white">
                <X size={21} />
              </button>
            </div>

            <div className="overflow-y-auto bg-gradient-to-br from-[#FFF8F9] via-white to-[#F2F8FC] p-6">
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E8DCE0] bg-white/95 p-5 shadow-sm md:grid-cols-2">
                <Field label="Promotion Name *">
                  <input value={form.name} onChange={(e) => updateForm("name", e.target.value)} placeholder="e.g. Summer Beverage Sale" className={promotionStyles.input} />
                </Field>

                <Field label="Promotion Type *">
                  <select value={form.promotionType} onChange={(e) => updateForm("promotionType", e.target.value)} className={promotionStyles.input}>
                    {Object.entries(typeLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </Field>

                <div className="md:col-span-2 promotion-description-wrap">
                  <Field label="Description">
                    <textarea
                      value={form.description}
                      onChange={(e) => updateForm("description", e.target.value)}
                      rows={3}
                      placeholder="Describe this promotion..."
                      className={`${promotionStyles.input} promotion-description-field`}
                    />
                  </Field>
                </div>

                {(form.promotionType === "PERCENTAGE" || form.promotionType === "FIXED") && (
                  <>
                    <Field label={form.promotionType === "PERCENTAGE" ? "Discount Percentage *" : "Discount Amount (₹) *"}>
                      <input type="number" min="0" value={form.discountValue} onChange={(e) => updateForm("discountValue", e.target.value)} className={promotionStyles.input} />
                    </Field>
                    <Field label="Maximum Discount (₹)">
                      <input type="number" min="0" value={form.maxDiscount} onChange={(e) => updateForm("maxDiscount", e.target.value)} placeholder="No maximum" className={promotionStyles.input} />
                    </Field>
                  </>
                )}

                {form.promotionType === "BUY_X_GET_Y" && (
                  <>
                    <Field label="Buy Quantity *">
                      <input type="number" min="1" value={form.buyQuantity} onChange={(e) => updateForm("buyQuantity", e.target.value)} className={promotionStyles.input} />
                    </Field>
                    <Field label="Get Quantity *">
                      <input type="number" min="1" value={form.getQuantity} onChange={(e) => updateForm("getQuantity", e.target.value)} className={promotionStyles.input} />
                    </Field>
                  </>
                )}

                <Field label="Minimum Order Value (₹)">
                  <input type="number" min="0" value={form.minOrderValue} onChange={(e) => updateForm("minOrderValue", e.target.value)} className={promotionStyles.input} />
                </Field>
                <Field label="Priority">
                  <input type="number" min="0" value={form.priority} onChange={(e) => updateForm("priority", e.target.value)} className={promotionStyles.input} />
                </Field>

                <Field label="Usage Limit">
                  <input type="number" min="1" value={form.usageLimit} onChange={(e) => updateForm("usageLimit", e.target.value)} placeholder="Unlimited" className={promotionStyles.input} />
                </Field>
                <Field label="Per Customer Limit">
                  <input type="number" min="1" value={form.perCustomerLimit} onChange={(e) => updateForm("perCustomerLimit", e.target.value)} placeholder="Unlimited" className={promotionStyles.input} />
                </Field>

                <Field label="Start Date & Time *">
                  <input type="datetime-local" value={form.startDate} onChange={(e) => updateForm("startDate", e.target.value)} className={promotionStyles.input} />
                </Field>
                <Field label="End Date & Time *">
                  <input type="datetime-local" value={form.endDate} onChange={(e) => updateForm("endDate", e.target.value)} className={promotionStyles.input} />
                </Field>

                <Field label="Initial Status">
                  <select value={form.status} onChange={(e) => updateForm("status", e.target.value)} className={promotionStyles.input}>
                    {["Draft", "Scheduled", "Active", "Paused"].map((value) => <option key={value}>{value}</option>)}
                  </select>
                </Field>

                <div className="flex items-center pt-6">
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={form.isStackable} onChange={(e) => updateForm("isStackable", e.target.checked)} className="h-4 w-4 accent-[#C8102E]" />
                    Allow stacking with other promotions
                  </label>
                </div>
              </div>

              {/* PRODUCT SELECTION */}
              <div className={`${promotionStyles.section} mt-6`}>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-semibold text-slate-900">Eligible Products *</h3>
                    <p className="mt-1 text-xs text-slate-500">Select the products covered by this offer.</p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {form.productIds.length} selected
                  </span>
                </div>

                
<div className="relative mt-4">
  <input
    value={productSearch}
    onChange={(e) => setProductSearch(e.target.value)}
    placeholder="Search SKU or product name..."
    className={promotionStyles.input}
  />
</div>


                <div className="mt-3 max-h-48 overflow-y-auto divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                  {products.length === 0 ? (
                    <p className="p-4 text-center text-sm text-slate-500">No products found.</p>
                  ) : products.map((product) => (
                    <label key={product.id} className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-slate-50">
                      <input type="checkbox" checked={form.productIds.includes(product.id)} onChange={() => toggleProduct(product.id)} className="h-4 w-4 accent-[#C8102E]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800">{product.name}</p>
                        <p className="text-xs text-slate-500">{product.sku}</p>
                      </div>
                      {product.sellingPrice != null && (
                        <span className="text-xs text-slate-500">{formatMoney(product.sellingPrice)}</span>
                      )}
                    </label>
                  ))}
                </div>

                {form.productIds.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    Selected product IDs: {form.productIds.length}
                  </p>
                )}
              </div>

              {error && (
                <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={16} /> {error}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-[#E8DCE0] bg-gradient-to-r from-[#FFF5F6] to-[#F1F7FB] px-6 py-4">
              <button
                onClick={() => setModal(null)}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                onClick={() => void savePromotion()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#C8102E] via-[#A5143C] to-[#005F99] px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#C8102E]/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#005F99]/25 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <Loader2 className="animate-spin" size={17} /> : <CheckCircle2 size={17} />}
                {modal === "edit" ? "Save Changes" : "Create Promotion"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODAL */}
      {modal === "view" && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Promotion Details</h2>
                <p className="mt-1 text-xs text-slate-500">{selected.promotionCode}</p>
              </div>
              <button onClick={() => setModal(null)} className="rounded-lg p-2 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-1 gap-0 overflow-hidden rounded-xl border border-slate-200 sm:grid-cols-2">
              <Detail label="Promotion Name" value={selected.name} />
              <Detail label="Promotion Type" value={typeLabels[selected.promotionType]} />
              <Detail label="Status" value={selected.status} />
              <Detail label="Discount" value={selected.discountValue != null ? (selected.promotionType === "PERCENTAGE" ? `${selected.discountValue}%` : formatMoney(selected.discountValue)) : "—"} />
              <Detail label="Minimum Order" value={formatMoney(selected.minOrderValue)} />
              <Detail label="Validity" value={`${formatDate(selected.startDate)} – ${formatDate(selected.endDate)}`} />
              <Detail label="Products" value={String(selected.productCount ?? selected.products?.length ?? 0)} />
              <Detail label="Redemptions" value={String(selected.usageCount ?? 0)} />
              <Detail label="Usage Limit" value={selected.usageLimit ? String(selected.usageLimit) : "Unlimited"} />
              <Detail label="Priority" value={String(selected.priority ?? 0)} />
              <div className="border-t border-slate-200 p-4 sm:col-span-2">
                <Detail label="Description" value={selected.description || "—"} />
              </div>
              <div className="border-t border-slate-200 bg-slate-50/50 p-4 sm:col-span-2">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Selected Products</p>
                <div className="flex flex-wrap gap-2">
                  {(selected.products ?? []).map((product) => (
                    <span key={product.id} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-700">
                      {product.name} ({product.sku})
                    </span>
                  ))}
                  {!selected.products?.length && <span className="text-sm text-slate-500">No product details available.</span>}
                </div>
              </div>
            </div>
            <div className="flex justify-end border-t border-slate-200 bg-slate-50 p-4">
             <button
  onClick={() => setModal(null)}
  className={promotionStyles.primaryButton}
>
  Close
</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}
      {modal === "delete" && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={22} />
            </div>
            <h2 className="mt-4 text-center text-lg font-bold text-slate-900">Delete Promotion?</h2>
            <p className="mt-2 text-center text-sm text-slate-500">
              Are you sure you want to delete <strong>{selected.name}</strong>?
              This action cannot be undone. Promotions with recorded usage may not be deletable.
            </p>
            {error && <p className="mt-3 text-center text-sm text-red-600">{error}</p>}
            <div className="mt-6 flex justify-center gap-2">
              <button onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700">Cancel</button>
              <button disabled={saving} onClick={() => void deletePromotion()} className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                {saving ? "Deleting..." : "Delete Promotion"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .input {
          width: 100%;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          background: white;
          padding: 10px 12px;
          font-size: 13px;
          color: #0f172a;
          outline: none;
        }
        .input:focus {
          border-color: #005f99;
          box-shadow: 0 0 0 2px rgba(0, 95, 153, 0.08);
        }
        .input::placeholder {
          color: #94a3b8;
        }

        :global(.promotions-offers-page .promotion-description-wrap),
        :global(.promotions-offers-page .promotion-description-wrap label),
        :global(.promotions-offers-page .promotion-description-wrap label span) {
          background: transparent !important;
          background-color: transparent !important;
        }

        :global(.promotions-offers-page textarea.promotion-description-field) {
          display: block;
          width: 100%;
          min-height: 88px;
          background: #ffffff !important;
          color: #334155 !important;
          border: 1px solid #d8dce5 !important;
          border-radius: 10px !important;
          resize: vertical;
        }

        :global(.promotions-offers-page textarea.promotion-description-field:focus) {
          background: #ffffff !important;
          border-color: #005f99 !important;
          box-shadow: 0 0 0 3px rgba(0, 95, 153, 0.10) !important;
          outline: none;
        }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-r border-slate-200 bg-white p-4">
      <p className={promotionStyles.label}>{label}</p>
      <p className={promotionStyles.value}>{value}</p>
    </div>
  );
}
