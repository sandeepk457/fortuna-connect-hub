
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowDownToLine,
  Boxes,
  CheckCircle2,
  CirclePlus,
  Package,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Tag,
} from "lucide-react";

type Product = {
  id: string;
  sku: string;
  name: string;
  category: string;
  category_id: string;
  brand: string;
  barcode: string;
  selling_price: number;
  tax_rate: number;
  status: string;
  track_serial: boolean;
};

type CategoryOption = {
  id: string;
  name: string;
};

type ProductStats = {
  total_products: number;
  active_products: number;
  inactive_products: number;
  draft_products: number;
};

const field =
  "h-9 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-xs text-[#263746] outline-none focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10";

type Tab = "All Products" | "Active" | "Inactive";

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value || 0);

function normalizeProduct(p: any, index: number): Product {
  const categoryValue =
    typeof p.category === "object" && p.category !== null
      ? p.category.name
      : p.category;

  return {
    id: String(p.id ?? p.product_id ?? index + 1),
    sku: String(p.sku ?? ""),
    name: String(p.name ?? p.product_name ?? ""),
    category: String(categoryValue ?? p.category_name ?? ""),
    category_id: String(p.category_id ?? p.categoryId ?? p.category?.id ?? ""),
    brand: String(p.brand ?? p.brand_name ?? ""),
    barcode: String(p.barcode ?? ""),
    selling_price: Number(p.selling_price ?? p.sellingPrice ?? 0),
    tax_rate: Number(p.tax_rate ?? p.taxRate ?? 0),
    status: String(p.status ?? "draft").toLowerCase(),
    track_serial: Boolean(p.track_serial ?? p.trackSerial),
  };
}

export default function ProductCataloguePage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [stats, setStats] = useState<ProductStats>({
    total_products: 0,
    active_products: 0,
    inactive_products: 0,
    draft_products: 0,
  });
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPagesFromApi, setTotalPagesFromApi] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [tab, setTab] = useState<Tab>("All Products");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  // Load category master values for the category filter.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await fetch("/api/backend/categories?limit=100&page=1", {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result?.message || "Unable to load categories.");
        }

        const payload = result?.data;
        const categoryRows = Array.isArray(payload?.categories)
          ? payload.categories
          : Array.isArray(payload?.items)
            ? payload.items
            : Array.isArray(payload)
              ? payload
              : [];

        setCategories(
          categoryRows
            .map((item: any) => ({
              id: String(item.id ?? item.category_id ?? ""),
              name: String(item.name ?? item.category_name ?? ""),
            }))
            .filter((item: CategoryOption) => item.id && item.name)
        );
      } catch (err) {
        if (!(err instanceof Error && err.name === "AbortError")) {
          // Product listing remains usable even if category filter fails.
          console.error("Category filter load failed:", err);
        }
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, []);

  // Server-side search, filtering and pagination.
  useEffect(() => {
    const controller = new AbortController();
    const debounce = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(pageSize),
        });
        if (search.trim()) params.set("search", search.trim());
        if (category) params.set("categoryId", category);
        if (tab !== "All Products") params.set("status", tab.toLowerCase());

        const response = await fetch(`/api/backend/products?${params.toString()}`, {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });
        const result = await response.json();

        if (!response.ok || result?.success === false) {
          throw new Error(
            result?.message || result?.error || "Unable to load product catalogue."
          );
        }

        const payload = result?.data ?? result;
        const rows = Array.isArray(payload?.products)
          ? payload.products
          : Array.isArray(payload?.items)
            ? payload.items
            : [];
        const apiStats = payload?.stats ?? {};
        const pagination = payload?.pagination ?? {};

        setProducts(rows.map(normalizeProduct));
        setStats({
          total_products: Number(apiStats.total_products ?? pagination.total ?? rows.length),
          active_products: Number(apiStats.active_products ?? 0),
          inactive_products: Number(apiStats.inactive_products ?? 0),
          draft_products: Number(apiStats.draft_products ?? 0),
        });
        setTotalRecords(Number(pagination.total ?? rows.length));
        setTotalPagesFromApi(Number(pagination.totalPages ?? 0));
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setProducts([]);
        setStats({
          total_products: 0,
          active_products: 0,
          inactive_products: 0,
          draft_products: 0,
        });
        setTotalRecords(0);
        setTotalPagesFromApi(0);
        setError(
          err instanceof Error ? err.message : "Unable to load product catalogue."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, search.trim() ? 350 : 0);

    return () => {
      window.clearTimeout(debounce);
      controller.abort();
    };
  }, [search, category, tab, page, pageSize, refreshKey]);

  // KPI cards and Quick Stats use server-provided catalogue totals.
  const totalProducts = stats.total_products;
  const activeProducts = stats.active_products;
  const inactiveProducts = stats.inactive_products;
  const categoryCount = categories.length;

  // The API already returns the requested page after applying filters.
  const filteredProducts = products;
  const visibleProducts = products;
  const currentPage = page;
  const totalPages = Math.max(1, totalPagesFromApi);

  // --------------------------------------------------
  // CSV EXPORT
  // --------------------------------------------------

  async function exportCsv() {
    try {
      const exportRows: Product[] = [];
      const exportLimit = 100;
      const firstParams = new URLSearchParams({ page: "1", limit: String(exportLimit) });
      if (search.trim()) firstParams.set("search", search.trim());
      if (category) firstParams.set("categoryId", category);
      if (tab !== "All Products") firstParams.set("status", tab.toLowerCase());

      const firstResponse = await fetch(`/api/backend/products?${firstParams.toString()}`, {
        cache: "no-store",
        credentials: "same-origin",
      });
      const firstResult = await firstResponse.json();
      if (!firstResponse.ok || firstResult?.success === false) {
        throw new Error(firstResult?.message || "Unable to export products.");
      }

      const firstPayload = firstResult?.data ?? firstResult;
      const firstRows = Array.isArray(firstPayload?.products) ? firstPayload.products : [];
      exportRows.push(...firstRows.map(normalizeProduct));
      const pages = Number(firstPayload?.pagination?.totalPages ?? 1);

      for (let exportPage = 2; exportPage <= pages; exportPage += 1) {
        const params = new URLSearchParams(firstParams);
        params.set("page", String(exportPage));
        const response = await fetch(`/api/backend/products?${params.toString()}`, {
          cache: "no-store",
          credentials: "same-origin",
        });
        const result = await response.json();
        if (!response.ok || result?.success === false) {
          throw new Error(result?.message || `Unable to export page ${exportPage}.`);
        }
        const payload = result?.data ?? result;
        const rows = Array.isArray(payload?.products) ? payload.products : [];
        exportRows.push(...rows.map(normalizeProduct));
      }

      const headers = [
        "SKU", "Product Name", "Category", "Brand", "Barcode",
        "Selling Price", "Tax Rate", "Status", "Serial Tracking",
      ];
      const rows = exportRows.map((p) => [
        p.sku, p.name, p.category, p.brand, p.barcode,
        p.selling_price, p.tax_rate, p.status, p.track_serial ? "Yes" : "No",
      ]);
      const csv = [headers, ...rows]
        .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "fortuna-product-catalogue.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to export product catalogue.");
    }
  }

  function resetFilters() {
    setSearch("");
    setCategory("");
    setTab("All Products");
    setPage(1);
  }

  // --------------------------------------------------
  // KPI CARD DATA
  // --------------------------------------------------

const kpis = [
  {
    title: "Total Products",
    value: totalProducts,
    description: "Products in catalogue",
    icon: Package,
    background: "bg-[#C8102E]",
    iconBackground: "bg-white/15",
  },
  {
    title: "Active Products",
    value: activeProducts,
    description: "Currently available",
    icon: CheckCircle2,
    background: "bg-[#005F99]",
    iconBackground: "bg-white/15",
  },
  {
    title: "Inactive Products",
    value: inactiveProducts,
    description: "Currently disabled",
    icon: Activity,
    background: "bg-[#A92D45]",
    iconBackground: "bg-white/15",
  },
  {
    title: "Categories Used",
    value: categoryCount,
    description: "Available categories",
    icon: Tag,
    background: "bg-[#087BAA]",
    iconBackground: "bg-white/15",
  },
];

  const tabs: { label: Tab; count: number }[] = [
    { label: "All Products", count: totalProducts },
    { label: "Active", count: activeProducts },
    { label: "Inactive", count: inactiveProducts },
  ];

  return (
    <main className="space-y-4 text-[#263746]">

      {/* ==================================================
          PAGE HEADER
      ================================================== */}

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-medium text-[#8A5360]">
            Home › Catalogue › Products
          </div>

          <h1 className="mt-1 text-xl font-bold text-[#4A1F2A]">
            Product Catalogue
          </h1>

          <p className="mt-1 text-xs text-[#687987]">
            Manage products, categories, brands and catalogue information.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setRefreshKey((current) => current + 1);
            }}
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#34495A] shadow-sm transition hover:border-[#005F99] hover:bg-[#F1F8FC] hover:text-[#005F99] disabled:opacity-50"
          >
            <RefreshCw size={14} />
            Refresh
          </button>

          <button
            type="button"
            onClick={exportCsv}
            disabled={!filteredProducts.length}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#C8102E] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#A90D27] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowDownToLine size={14} />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => router.push("/products/new")}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#005F99] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#004C7A]"
          >
            <CirclePlus size={15} />
            Create Product
          </button>
        </div>
      </header>

      {/* ==================================================
          DATABASE ERROR
          Only shown when API mode is enabled and fails.
      ================================================== */}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <strong>Product Catalogue Error:</strong> {error}
        </div>
      )}

      {/* ==================================================
          PREMIUM FORTUNA KPI CARDS
      ================================================== */}

        
{/* ==================================================
    PREMIUM FORTUNA KPI CARDS
================================================== */}

<section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
  {kpis.map((item, index) => {
    const Icon = item.icon;

    return (
      <div
        key={item.title}
        className={`fortuna-kpi-card relative overflow-hidden rounded-xl ${item.background} p-4 text-white shadow-md transition duration-200 hover:-translate-y-0.5 hover:shadow-lg`}
      >
        {/* Decorative background circles */}
        <div className="pointer-events-none absolute -right-5 -top-8 h-28 w-28 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-1 -top-3 h-20 w-20 rounded-full border border-white/10" />

        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="fortuna-kpi-title text-xs font-semibold">
              {item.title}
            </p>

            <p className="fortuna-kpi-value mt-2 text-3xl font-bold tracking-tight">
              {loading ? "—" : item.value}
            </p>

            <p className="fortuna-kpi-description mt-1 text-[10px] font-medium">
              {item.description}
            </p>
          </div>

          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconBackground}`}
          >
            <Icon size={22} strokeWidth={2} color="#FFFFFF" />
          </div>
        </div>

        <div className="fortuna-kpi-footer relative mt-3 flex items-center justify-between border-t border-white/20 pt-2">
          <span className="text-[10px] font-medium">
            PRODUCT CATALOGUE
          </span>

          <span className="text-[10px] font-bold">
            0{index + 1}
          </span>
        </div>
      </div>
    );
  })}
</section>


      {/* ==================================================
          PRODUCT LIST + RIGHT QUICK STATS
      ================================================== */}

      <section className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">

        {/* ==================================================
            PRODUCT LIST CARD
        ================================================== */}

        <div className="min-w-0 overflow-hidden rounded-xl border border-[#D7E0E8] bg-white shadow-sm">

          {/* LIST TITLE */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-lg font-bold text-[#4A1F2A]">
                Product List
              </h2>

              <p className="mt-0.5 text-[11px] text-[#71808D]">
                View and manage your product catalogue.
              </p>
            </div>

            <span className="text-[11px] font-medium text-[#71808D]">
              {totalRecords} records found
            </span>
          </div>

          {/* SIMS STYLE RED ACTIVE TABS */}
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
                  className={`rounded-t-lg border px-4 py-2.5 text-xs font-bold transition-all ${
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

          {/* FILTER BAR */}
          <div className="grid grid-cols-1 gap-2 border-b border-[#E3E9EE] bg-[#FAFBFC] p-3 md:grid-cols-[minmax(180px,1fr)_180px_auto]">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8795A1]"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search SKU, product, brand or barcode..."
                className={`${field} pl-9`}
              />
            </div>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className={field}
            >
              <option value="">All Categories</option>

              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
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

          {/* PRODUCT TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead className="bg-[#C8102E] text-white">
                <tr>
                  {[
                    "SKU",
                    "Product Name",
                    "Category",
                    "Brand",
                    "Barcode",
                    "Selling Price",
                    "Tax",
                    "Status",
                    "Serial Tracking",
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
                  <tr>
                    <td
                      colSpan={10}
                      className="px-4 py-12 text-center text-xs text-[#71808D]"
                    >
                      Loading products...
                    </td>
                  </tr>
                ) : visibleProducts.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center">
                      <Boxes
                        size={30}
                        className="mx-auto mb-3 text-[#A8B4BE]"
                      />

                      <p className="text-sm font-semibold text-[#4A1F2A]">
                        No products found
                      </p>

                      <p className="mt-1 text-[11px] text-[#7B8995]">
                        Change filters or create your first product.
                      </p>
                    </td>
                  </tr>
                ) : (
                  visibleProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="transition-colors hover:bg-[#FFF8F9]"
                    >
                      <td className="whitespace-nowrap px-3 py-4 text-xs font-bold text-[#005F99]">
                        {product.sku || "—"}
                      </td>

                      <td className="px-3 py-4 text-xs font-semibold text-[#3F2931]">
                        {product.name || "—"}
                      </td>

                      <td className="px-3 py-4 text-xs text-[#526575]">
                        {product.category || "—"}
                      </td>

                      <td className="px-3 py-4 text-xs text-[#526575]">
                        {product.brand || "—"}
                      </td>

                      <td className="px-3 py-4 text-xs text-[#526575]">
                        {product.barcode || "—"}
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-xs font-bold text-[#3F2931]">
                        {money(product.selling_price)}
                      </td>

                      <td className="px-3 py-4 text-xs text-[#526575]">
                        {product.tax_rate}%
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            product.status.toLowerCase() === "active"
                              ? "bg-[#E4F7EC] text-[#16834A]"
                              : "bg-[#F1F3F5] text-[#647482]"
                          }`}
                        >
                          {product.status.charAt(0).toUpperCase() + product.status.slice(1)}
                        </span>
                      </td>

                      <td className="px-3 py-4 text-xs text-[#526575]">
                        {product.track_serial ? "Enabled" : "No"}
                      </td>

                      <td className="px-3 py-4">
                        <button
                          type="button"
                          onClick={() => router.push(`/products/${product.id}`)}
                          className="text-xs font-bold text-[#005F99] transition hover:text-[#C8102E]"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E9EE] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#71808D]">
              <span>Rows per page</span>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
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
                {totalRecords ? (currentPage - 1) * pageSize + 1 : 0}
                –
                {Math.min(currentPage * pageSize, totalRecords)}{" "}
                of {totalRecords}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-[11px] font-semibold transition hover:border-[#005F99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="whitespace-nowrap text-[11px] font-semibold text-[#526575]">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setPage((p) => Math.min(totalPages, p + 1))
                }
                className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-[11px] font-semibold transition hover:border-[#005F99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </footer>
        </div>

        {/* ==================================================
            RIGHT SIDE QUICK STATS
        ================================================== */}

        <aside className="rounded-xl border border-[#D7E0E8] bg-white p-4 shadow-sm">

          {/* QUICK STATS HEADER */}
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#4A1F2A]">
              Quick Stats
            </h3>

            <span className="h-2 w-2 rounded-full bg-[#C8102E]" />
          </div>

          {/* LIVE COUNTS */}
          <div className="space-y-3">
            {[
              {
                label: "Total Products",
                value: totalProducts,
                badge: "bg-[#EAF0F4] text-[#3F2931]",
              },
              {
                label: "Active Products",
                value: activeProducts,
                badge: "bg-[#DDF7E8] text-[#16834A]",
              },
              {
                label: "Inactive Products",
                value: inactiveProducts,
                badge: "bg-[#F1F3F5] text-[#647482]",
              },
              {
                label: "Categories Used",
                value: categoryCount,
                badge: "bg-[#E5F3FA] text-[#005F99]",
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
                  className={`min-w-8 rounded-full px-2.5 py-1 text-center text-[11px] font-bold ${item.badge}`}
                >
                  {loading ? "—" : item.value}
                </span>
              </div>
            ))}
          </div>

          {/* SEPARATOR */}
          <div className="my-4 border-t border-[#E3E9EE]" />

          {/* ACTIVE RATIO */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#68434C]">Active Ratio</span>

              <strong className="text-[#16834A]">
                {totalProducts
                  ? `${Math.round(
                      (activeProducts / totalProducts) * 100
                    )}%`
                  : "0%"}
              </strong>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-[#EEF2F5]">
              <div
                className="h-full rounded-full bg-[#16834A] transition-all"
                style={{
                  width: `${
                    totalProducts
                      ? (activeProducts / totalProducts) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {/* FILTER TIP */}
          <div className="mt-4 rounded-lg border border-[#D9E5ED] bg-[#F2F7FA] p-3 text-[11px] leading-5 text-[#536B7B]">
            <strong className="text-[#005F99]">Tip:</strong> Search by SKU,
            product name, brand or barcode. Use category filters to narrow
            down the catalogue.
          </div>

          {/* CATALOGUE NOTE */}
          <div className="mt-2 rounded-lg border border-[#F0D4DA] bg-[#FFF6F7] p-3 text-[11px] leading-5 text-[#74404B]">
            <strong className="text-[#C8102E]">Catalogue:</strong> Keep
            product names, brands and categories updated for accurate
            website publishing.
          </div>
        </aside>
      </section>
    </main>
  );
}
