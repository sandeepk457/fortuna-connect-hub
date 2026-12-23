
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RotateCcw,
  Pencil,
  Eye,
  FolderTree,
  Layers3,
  Package,
  CheckCircle2,
  XCircle,
  MoreHorizontal,
  X,
  Save,
  Tag,
  Activity,
  AlertCircle,
  RefreshCw,
  Download,
} from "lucide-react";

type CategoryStatus = "Active" | "Inactive";

type Category = {
  id: string;
  code: string;
  name: string;
  description: string;
  parentId: string | null;
  parentCategory: string;
  productCount: number;
  status: CategoryStatus;
  createdAt: string;
};

type CategoryStats = {
  total_categories: number;
  active_categories: number;
  inactive_categories: number;
  categories_with_products: number;
  total_products: number;
  unused_categories: number;
};

type CategoryForm = {
  code: string;
  name: string;
  description: string;
  parentId: string;
  status: CategoryStatus;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    stats?: CategoryStats;
  };
  errors?: Array<{ message?: string }>;
};

const API_URL = "/api/backend/categories";
const PAGE_SIZE = 8;

const emptyForm: CategoryForm = {
  code: "",
  name: "",
  description: "",
  parentId: "",
  status: "Active",
};

const emptyStats: CategoryStats = {
  total_categories: 0,
  active_categories: 0,
  inactive_categories: 0,
  categories_with_products: 0,
  total_products: 0,
  unused_categories: 0,
};

function mapCategory(item: any): Category {
  return {
    id: String(item.id),
    code: item.category_code ?? item.code ?? "",
    name: item.name ?? "",
    description: item.description ?? "",
    parentId: item.parent_id ?? item.parentId ?? null,
    parentCategory: item.parent_name ?? item.parentCategory ?? "Main Category",
    productCount: Number(item.product_count ?? item.productCount ?? 0),
    status:
      String(item.status).toLowerCase() === "inactive"
        ? "Inactive"
        : "Active",
    createdAt: item.created_at ?? item.createdAt ?? "",
  };
}

async function readApiResponse<T>(response: Response): Promise<ApiResponse<T>> {
  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    const message =
      result?.message ||
      result?.errors?.[0]?.message ||
      `Request failed (${response.status})`;

    throw new Error(message);
  }

  return result as ApiResponse<T>;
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

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [parentOptions, setParentOptions] = useState<Category[]>([]);
  const [stats, setStats] = useState<CategoryStats>(emptyStats);

  const [activeTab, setActiveTab] = useState<
    "All" | "Active" | "Inactive"
  >("All");

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCategories, setTotalCategories] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);
  const [viewOnly, setViewOnly] = useState(false);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [formError, setFormError] = useState("");

  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(
    null
  );

  const statusFilter =
    activeTab === "All" ? "all" : activeTab.toLowerCase();

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(PAGE_SIZE),
        search: search.trim(),
        status: statusFilter,
      });

      const response = await fetch(`${API_URL}?${params.toString()}`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await readApiResponse<any[]>(response);

      const rows = Array.isArray(result.data) ? result.data : [];

      setCategories(rows.map(mapCategory));
      setTotalCategories(Number(result.meta?.total ?? 0));
      setTotalPages(Number(result.meta?.totalPages ?? 0));

      if (result.meta?.stats) {
        setStats({
          total_categories: Number(
            result.meta.stats.total_categories ?? 0
          ),
          active_categories: Number(
            result.meta.stats.active_categories ?? 0
          ),
          inactive_categories: Number(
            result.meta.stats.inactive_categories ?? 0
          ),
          categories_with_products: Number(
            result.meta.stats.categories_with_products ?? 0
          ),
          total_products: Number(result.meta.stats.total_products ?? 0),
          unused_categories: Number(
            result.meta.stats.unused_categories ?? 0
          ),
        });
      } else {
        setStats(emptyStats);
      }
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Unable to load categories."
      );
      setCategories([]);
      setTotalCategories(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, statusFilter]);

  const loadParentOptions = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: "1",
        limit: "100",
        status: "active",
      });

      const response = await fetch(`${API_URL}?${params.toString()}`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await readApiResponse<any[]>(response);

      setParentOptions(
        (Array.isArray(result.data) ? result.data : []).map(mapCategory)
      );
    } catch (error) {
      console.error("Unable to load parent categories:", error);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadParentOptions();
  }, [loadParentOptions]);

  useEffect(() => {
    if (!success) return;

    const timeout = window.setTimeout(() => setSuccess(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [success]);

  const totalProducts = stats.total_products;
  const activeCategories = stats.active_categories;
  const inactiveCategories = stats.inactive_categories;

  const totalRecords = stats.total_categories;

  const totalPagesDisplay = Math.max(totalPages, 1);

  const filteredCategories = categories;

  const paginatedCategories = useMemo(
    () => filteredCategories,
    [filteredCategories]
  );

  function resetFilters() {
    setSearch("");
    setActiveTab("All");
    setCurrentPage(1);
  }

  function openCreateModal() {
    setEditingCategory(null);
    setForm(emptyForm);
    setViewOnly(false);
    setFormError("");
    setShowModal(true);
  }

  function openEditModal(category: Category, readOnly = false) {
    setEditingCategory(category);

    setForm({
      code: category.code,
      name: category.name,
      description: category.description,
      parentId: category.parentId ?? "",
      status: category.status,
    });

    setViewOnly(readOnly);
    setFormError("");
    setShowModal(true);
  }

  function closeModal() {
    if (saving) return;

    setShowModal(false);
    setEditingCategory(null);
    setForm(emptyForm);
    setFormError("");
  }

  async function handleSave() {
    setFormError("");
    setSuccess("");

    const code = form.code.trim().toUpperCase();
    const name = form.name.trim();

    if (!code || !name) {
      setFormError("Category Code and Category Name are required.");
      return;
    }

    if (editingCategory && !editingCategory.id) {
      setFormError("Invalid category ID.");
      return;
    }

    const payload = {
      code,
      name,
      description: form.description.trim(),
      parentId: form.parentId || null,
      status: form.status.toLowerCase(),
    };

    setSaving(true);

    try {
      const isEditing = Boolean(editingCategory);

      const response = await fetch(
        isEditing
          ? `${API_URL}/${editingCategory!.id}`
          : API_URL,
        {
          method: isEditing ? "PUT" : "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      await readApiResponse(response);

      setShowModal(false);
      setEditingCategory(null);
      setForm(emptyForm);

      setSuccess(
        isEditing
          ? "Category updated successfully."
          : "Category created successfully."
      );

      if (!isEditing) {
        setCurrentPage(1);
      }

      await Promise.all([loadCategories(), loadParentOptions()]);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to save category."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(category: Category) {
    const nextStatus =
      category.status === "Active" ? "inactive" : "active";

    const confirmed = window.confirm(
      `${nextStatus === "inactive" ? "Deactivate" : "Activate"} "${category.name}"?`
    );

    if (!confirmed) return;

    setStatusUpdatingId(category.id);
    setPageError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/${category.id}/status`,
        {
          method: "PATCH",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      await readApiResponse(response);

      setSuccess(
        nextStatus === "active"
          ? "Category activated successfully."
          : "Category deactivated successfully."
      );

      await Promise.all([loadCategories(), loadParentOptions()]);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Unable to update category status."
      );
    } finally {
      setStatusUpdatingId(null);
    }
  }

  async function exportCSV() {
    try {
      const params = new URLSearchParams({
        page: "1",
        limit: "100",
        search: search.trim(),
        status: statusFilter,
      });

      const response = await fetch(`${API_URL}?${params.toString()}`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await readApiResponse<any[]>(response);

      const rows = Array.isArray(result.data) ? result.data : [];

      const header = [
        "Category Code",
        "Category Name",
        "Description",
        "Parent Category",
        "Products",
        "Status",
        "Created Date",
      ];

      const csvRows = rows.map((raw) => {
        const item = mapCategory(raw);

        return [
          item.code,
          item.name,
          item.description,
          item.parentCategory,
          item.productCount,
          item.status,
          formatDate(item.createdAt),
        ];
      });

      const csv = [header, ...csvRows]
        .map((row) =>
          row
            .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
            .join(",")
        )
        .join("\n");

      const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "fortuna-categories.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? `Export failed: ${error.message}`
          : "Unable to export categories."
      );
    }
  }

  const inputClass =
    "h-10 w-full rounded-md border border-[#D7E0E8] bg-white px-3 text-sm text-[#4A1F2A] outline-none transition focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10 disabled:bg-[#F4F6F8]";

  const labelClass =
    "mb-1.5 block text-xs font-semibold text-[#5B2632]";

  return (
    <div className="category-master-page space-y-5 pb-8">
      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <FolderTree size={17} className="text-[#C8102E]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#80505A]">
              Fortuna Connect Hub / Masters
            </span>
          </div>

          <h1 className="text-2xl font-bold text-[#4A1F2A]">
            Category Master
          </h1>

          <p className="mt-1 text-sm text-[#80505A]">
            Manage product categories and organise your business catalogue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void Promise.all([loadCategories(), loadParentOptions()]);
            }}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#D7E0E8] bg-white px-3 text-sm font-semibold text-[#005F99] hover:bg-[#F2F7FA] disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#C8102E] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A50D25]"
          >
            <Plus size={17} />
            Add Category
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS */}
      {pageError && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-[#F2C5CD] bg-[#FFF1F3] p-3 text-xs text-[#B10F2A]">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{pageError}</span>
          </div>
          <button
            type="button"
            onClick={() => setPageError("")}
            className="shrink-0"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-[#BDE5CC] bg-[#F0FBF4] p-3 text-xs font-medium text-[#18834A]">
          <CheckCircle2 size={16} />
          {success}
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="fortuna-kpi-card rounded-xl bg-[#C8102E] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <p className="fortuna-kpi-title text-xs font-semibold text-white">
              Total Categories
            </p>
            <FolderTree size={21} />
          </div>
          <p className="fortuna-kpi-value mt-3 text-3xl font-bold text-white">
            {stats.total_categories}
          </p>
          <p className="fortuna-kpi-description mt-1 text-xs text-white/90">
            All registered categories
          </p>
        </div>

        <div className="fortuna-kpi-card rounded-xl bg-[#005F99] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <p className="fortuna-kpi-title text-xs font-semibold text-white">
              Active Categories
            </p>
            <CheckCircle2 size={21} />
          </div>
          <p className="fortuna-kpi-value mt-3 text-3xl font-bold text-white">
            {stats.active_categories}
          </p>
          <p className="fortuna-kpi-description mt-1 text-xs text-white/90">
            Currently available
          </p>
        </div>

        <div className="fortuna-kpi-card rounded-xl bg-[#A92D45] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <p className="fortuna-kpi-title text-xs font-semibold text-white">
              Inactive Categories
            </p>
            <XCircle size={21} />
          </div>
          <p className="fortuna-kpi-value mt-3 text-3xl font-bold text-white">
            {stats.inactive_categories}
          </p>
          <p className="fortuna-kpi-description mt-1 text-xs text-white/90">
            Currently disabled
          </p>
        </div>

        <div className="fortuna-kpi-card rounded-xl bg-[#087BAA] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <p className="fortuna-kpi-title text-xs font-semibold text-white">
              Products Linked
            </p>
            <Package size={21} />
          </div>
          <p className="fortuna-kpi-value mt-3 text-3xl font-bold text-white">
            {stats.total_products}
          </p>
          <p className="fortuna-kpi-description mt-1 text-xs text-white/90">
            Across all categories
          </p>
        </div>
      </div>

      {/* MAIN LIST + QUICK STATS */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
        {/* CATEGORY LIST */}
        <section className="min-w-0 overflow-hidden rounded-xl border border-[#D7E0E8] bg-white shadow-sm">
          <div className="border-b border-[#E6EBF0] px-4 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#4A1F2A]">
                  Category List
                </h2>
                <p className="mt-1 text-xs text-[#80505A]">
                  View and manage your product categories
                </p>
              </div>

              <button
                type="button"
                onClick={() => void exportCSV()}
                disabled={loading || totalCategories === 0}
                className="inline-flex items-center gap-2 rounded-md border border-[#D7E0E8] px-3 py-2 text-xs font-semibold text-[#005F99] hover:bg-[#F2F7FA] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download size={14} />
                Export CSV
              </button>
            </div>

            {/* TABS */}
            <div className="mt-4 flex flex-wrap gap-5">
              {(["All", "Active", "Inactive"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setCurrentPage(1);
                  }}
                  className={`relative pb-3 text-xs font-bold transition ${
                    activeTab === tab
                      ? "text-[#C8102E]"
                      : "text-[#80505A] hover:text-[#C8102E]"
                  }`}
                >
                  {tab}{" "}
                  <span
                    className={`ml-1 rounded-full px-2 py-0.5 text-[10px] ${
                      activeTab === tab
                        ? "bg-[#FCE8EC] text-[#C8102E]"
                        : "bg-[#F2F4F6] text-[#71808D]"
                    }`}
                  >
                    {tab === "All"
                      ? stats.total_categories
                      : tab === "Active"
                        ? stats.active_categories
                        : stats.inactive_categories}
                  </span>

                  {activeTab === tab && (
                    <span className="absolute bottom-0 left-0 h-[2px] w-full rounded-full bg-[#C8102E]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* FILTER BAR */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[#E6EBF0] bg-[#FAFBFC] p-3">
            <div className="relative min-w-[200px] flex-1">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A98A4]"
              />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search category code or name..."
                className="h-9 w-full rounded-md border border-[#D7E0E8] bg-white pl-9 pr-3 text-xs text-[#4A1F2A] outline-none focus:border-[#005F99]"
              />
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#D7E0E8] bg-white px-3 text-xs font-semibold text-[#5B2632] hover:bg-[#F5F7F9]"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          {/* TABLE */}
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="bg-[#C8102E] text-white">
                  <th className="px-4 py-3 text-[11px] font-bold">S.No</th>
                  <th className="px-4 py-3 text-[11px] font-bold">
                    Category
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold">
                    Description
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold">
                    Parent Category
                  </th>
                  <th className="px-4 py-3 text-center text-[11px] font-bold">
                    Products
                  </th>
                  <th className="px-4 py-3 text-center text-[11px] font-bold">
                    Status
                  </th>
                  <th className="px-4 py-3 text-center text-[11px] font-bold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-14 text-center">
                      <RefreshCw
                        size={24}
                        className="mx-auto mb-2 animate-spin text-[#005F99]"
                      />
                      <p className="text-xs font-medium text-[#71808D]">
                        Loading categories from database...
                      </p>
                    </td>
                  </tr>
                ) : (
                  <>
                    {paginatedCategories.map((category, index) => (
                      <tr
                        key={category.id}
                        className="border-b border-[#EDF0F3] transition hover:bg-[#FFF9FA]"
                      >
                        <td className="px-4 py-3 text-xs text-[#71808D]">
                          {(currentPage - 1) * PAGE_SIZE + index + 1}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FCE8EC] text-[#C8102E]">
                              <Tag size={15} />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-[#4A1F2A]">
                                {category.name}
                              </p>
                              <p className="mt-0.5 text-[10px] text-[#8A98A4]">
                                {category.code || "—"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="max-w-[200px] px-4 py-3 text-xs text-[#71808D]">
                          <span className="line-clamp-2">
                            {category.description || "—"}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-xs text-[#5B2632]">
                          {category.parentCategory || "Main Category"}
                        </td>

                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex min-w-8 items-center justify-center rounded-full bg-[#EAF3F9] px-2 py-1 text-xs font-bold text-[#005F99]">
                            {category.productCount}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                              category.status === "Active"
                                ? "bg-[#E7F6ED] text-[#18834A]"
                                : "bg-[#FCE8EC] text-[#C8102E]"
                            }`}
                          >
                            {category.status}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              type="button"
                              title="View Category"
                              onClick={() => openEditModal(category, true)}
                              className="text-[#005F99] hover:text-[#C8102E]"
                            >
                              <Eye size={15} />
                            </button>

                            <button
                              type="button"
                              title="Edit Category"
                              onClick={() => openEditModal(category)}
                              className="text-[#005F99] hover:text-[#C8102E]"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              title={
                                category.status === "Active"
                                  ? "Deactivate Category"
                                  : "Activate Category"
                              }
                              disabled={statusUpdatingId === category.id}
                              onClick={() => void toggleStatus(category)}
                              className="text-[#80505A] hover:text-[#C8102E] disabled:opacity-40"
                            >
                              {statusUpdatingId === category.id ? (
                                <RefreshCw
                                  size={15}
                                  className="animate-spin"
                                />
                              ) : (
                                <MoreHorizontal size={17} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {paginatedCategories.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center">
                          <FolderTree
                            size={30}
                            className="mx-auto mb-2 text-[#B5C0CA]"
                          />
                          <p className="text-sm font-semibold text-[#5B2632]">
                            No categories found
                          </p>
                          <p className="mt-1 text-xs text-[#8A98A4]">
                            {search
                              ? "Try another search."
                              : "Create your first category to get started."}
                          </p>
                          {!search && (
                            <button
                              type="button"
                              onClick={openCreateModal}
                              className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#C8102E]"
                            >
                              <Plus size={14} />
                              Add Category
                            </button>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EBF0] px-4 py-3">
            <p className="text-xs text-[#80505A]">
              Showing{" "}
              {totalCategories === 0
                ? 0
                : (currentPage - 1) * PAGE_SIZE + 1}{" "}
              to {Math.min(currentPage * PAGE_SIZE, totalCategories)} of{" "}
              {totalCategories} categories
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1 || loading}
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
                className="rounded-md border border-[#D7E0E8] px-3 py-1.5 text-xs font-semibold text-[#5B2632] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-xs font-semibold text-[#5B2632]">
                {currentPage} / {totalPagesDisplay}
              </span>

              <button
                type="button"
                disabled={
                  loading ||
                  totalPages === 0 ||
                  currentPage >= totalPages
                }
                onClick={() =>
                  setCurrentPage((page) => page + 1)
                }
                className="rounded-md border border-[#D7E0E8] px-3 py-1.5 text-xs font-semibold text-[#5B2632] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        {/* QUICK STATS */}
        <aside className="space-y-4">
          <section className="rounded-xl border border-[#D7E0E8] bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Activity size={17} className="text-[#C8102E]" />
              <h2 className="text-sm font-bold text-[#4A1F2A]">
                Quick Stats
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs text-[#80505A]">
                    Active Categories
                  </span>
                  <span className="text-xs font-bold text-[#18834A]">
                    {activeCategories}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EDF0F3]">
                  <div
                    className="h-full rounded-full bg-[#18834A]"
                    style={{
                      width: `${
                        totalRecords
                          ? (activeCategories / totalRecords) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs text-[#80505A]">
                    Inactive Categories
                  </span>
                  <span className="text-xs font-bold text-[#C8102E]">
                    {inactiveCategories}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EDF0F3]">
                  <div
                    className="h-full rounded-full bg-[#C8102E]"
                    style={{
                      width: `${
                        totalRecords
                          ? (inactiveCategories / totalRecords) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-[#F4F8FB] p-3">
                <p className="text-[10px] font-medium text-[#71808D]">
                  Total Products
                </p>
                <p className="mt-1 text-xl font-bold text-[#005F99]">
                  {stats.total_products}
                </p>
              </div>

              <div className="rounded-lg bg-[#FFF3F5] p-3">
                <p className="text-[10px] font-medium text-[#71808D]">
                  Unused Categories
                </p>
                <p className="mt-1 text-xl font-bold text-[#C8102E]">
                  {stats.unused_categories}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#D7E0E8] bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Layers3 size={17} className="text-[#005F99]" />
              <h2 className="text-sm font-bold text-[#4A1F2A]">
                Category Insights
              </h2>
            </div>

            <div className="space-y-3">
              {categories
                .filter((item) => item.productCount > 0)
                .sort((a, b) => b.productCount - a.productCount)
                .slice(0, 4)
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#5B2632]">
                        {item.name}
                      </p>
                      <p className="text-[10px] text-[#8A98A4]">
                        {item.code}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-[#EAF3F9] px-2 py-1 text-xs font-bold text-[#005F99]">
                      {item.productCount}
                    </span>
                  </div>
                ))}

              {categories.every((item) => item.productCount === 0) && (
                <p className="py-3 text-center text-xs text-[#8A98A4]">
                  No linked products yet.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[#F1D7DD] bg-[#FFF8F9] p-4">
            <div className="flex items-start gap-2">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0 text-[#C8102E]"
              />
              <div>
                <h3 className="text-xs font-bold text-[#A50D25]">
                  Category Management
                </h3>
                <p className="mt-1 text-[11px] leading-5 text-[#80505A]">
                  Categories linked to products should be deactivated instead
                  of deleted to preserve product records.
                </p>
              </div>
            </div>
          </section>
        </aside>
      </div>

      {/* CREATE / EDIT / VIEW MODAL */}
      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#111827]/60 p-4 backdrop-blur-[3px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-2xl">
            {/* MODAL HEADER */}
            <div className="fortuna-header-white flex items-center justify-between bg-gradient-to-r from-[#C8102E] to-[#005F99] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-white">
                  <FolderTree size={19} />
                </div>

                <div>
                  <h2 className="text-base font-bold text-white">
                    {viewOnly
                      ? "View Category"
                      : editingCategory
                        ? "Edit Category"
                        : "Create Category"}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-white/80">
                    Category Master Management
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-md p-1.5 text-white transition hover:bg-white/15"
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL BODY */}
            <div className="space-y-4 p-5">
              {formError && (
                <div className="flex items-center gap-2 rounded-md border border-[#F2C5CD] bg-[#FFF1F3] p-3 text-xs font-medium text-[#B10F2A]">
                  <AlertCircle size={15} />
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Category Code <span className="text-[#C8102E]">*</span>
                  </label>
                  <input
                    value={form.code}
                    onChange={(event) =>
                      setForm({ ...form, code: event.target.value })
                    }
                    disabled={viewOnly || !!editingCategory || saving}
                    placeholder="e.g. CAT-001"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Category Name <span className="text-[#C8102E]">*</span>
                  </label>
                  <input
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    disabled={viewOnly || saving}
                    placeholder="Enter category name"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Description</label>
                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm({ ...form, description: event.target.value })
                    }
                    disabled={viewOnly || saving}
                    rows={3}
                    placeholder="Enter category description"
                    className="w-full resize-none rounded-md border border-[#D7E0E8] bg-white px-3 py-2.5 text-sm text-[#4A1F2A] outline-none focus:border-[#005F99] disabled:bg-[#F4F6F8]"
                  />
                </div>

                <div>
                  <label className={labelClass}>Parent Category</label>
                  <select
                    value={form.parentId}
                    onChange={(event) =>
                      setForm({ ...form, parentId: event.target.value })
                    }
                    disabled={viewOnly || saving}
                    className={inputClass}
                  >
                    <option value="">Main Category</option>
                    {parentOptions
                      .filter(
                        (item) =>
                          item.id !== editingCategory?.id &&
                          item.status === "Active"
                      )
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Status</label>
                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        status: event.target.value as CategoryStatus,
                      })
                    }
                    disabled={viewOnly || saving}
                    className={inputClass}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {editingCategory && (
                <div className="rounded-lg bg-[#F4F8FB] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#71808D]">
                      Linked Products
                    </span>
                    <span className="text-sm font-bold text-[#005F99]">
                      {editingCategory.productCount}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-[#71808D]">
                      Created Date
                    </span>
                    <span className="text-xs font-semibold text-[#5B2632]">
                      {formatDate(editingCategory.createdAt)}
                    </span>
                  </div>
                </div>
              )}

              <p className="text-[10px] text-[#8A98A4]">
                * Mandatory fields. Category Code and Category Name must be
                unique.
              </p>
            </div>

            {/* MODAL FOOTER */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E6EBF0] bg-[#FAFBFC] px-5 py-4">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="h-9 rounded-md border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#5B2632] hover:bg-[#F4F6F8] disabled:opacity-50"
              >
                {viewOnly ? "Close" : "Cancel"}
              </button>

              {!viewOnly && (
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#C8102E] px-5 text-xs font-bold text-white hover:bg-[#A50D25] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}
                  {saving
                    ? "Saving..."
                    : editingCategory
                      ? "Update Category"
                      : "Save Category"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
