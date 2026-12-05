
"use client";

import { useEffect, useMemo, useState } from "react";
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
  brand: string;
  barcode: string;
  selling_price: number;
  tax_rate: number;
  status: string;
  track_serial: boolean;
};

/*
 * UI DEMO MODE
 * true  = display static sample products
 * false = load products from /api/products
 */
const USE_SAMPLE_DATA = true;

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "1",
    sku: "PEP-500ML",
    name: "Pepsi 500 ML",
    category: "Beverages",
    brand: "Pepsi",
    barcode: "8901234567012",
    selling_price: 40,
    tax_rate: 18,
    status: "Active",
    track_serial: false,
  },
  {
    id: "2",
    sku: "PEP-750ML",
    name: "Pepsi 750 ML",
    category: "Beverages",
    brand: "Pepsi",
    barcode: "8901234567013",
    selling_price: 50,
    tax_rate: 18,
    status: "Active",
    track_serial: false,
  },
  {
    id: "3",
    sku: "7UP-500ML",
    name: "7UP 500 ML",
    category: "Beverages",
    brand: "7UP",
    barcode: "8901234567014",
    selling_price: 40,
    tax_rate: 18,
    status: "Active",
    track_serial: false,
  },
  {
    id: "4",
    sku: "MIR-250ML",
    name: "Mirinda 250 ML",
    category: "Beverages",
    brand: "Mirinda",
    barcode: "8901234567015",
    selling_price: 25,
    tax_rate: 18,
    status: "Inactive",
    track_serial: false,
  },
  {
    id: "5",
    sku: "AQUA-1L",
    name: "Aquafina 1 Litre",
    category: "Water",
    brand: "Aquafina",
    barcode: "8901234567016",
    selling_price: 20,
    tax_rate: 12,
    status: "Active",
    track_serial: false,
  },
  {
    id: "6",
    sku: "LAYS-50G",
    name: "Lay's Classic 50 G",
    category: "Snacks",
    brand: "Lay's",
    barcode: "8901234567017",
    selling_price: 20,
    tax_rate: 12,
    status: "Active",
    track_serial: false,
  },
];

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
  return {
    id: String(p.id ?? p.product_id ?? index + 1),
    sku: String(p.sku ?? ""),
    name: String(p.name ?? p.product_name ?? ""),
    category: String(p.category ?? p.category_name ?? ""),
    brand: String(p.brand ?? p.brand_name ?? ""),
    barcode: String(p.barcode ?? ""),
    selling_price: Number(p.selling_price ?? p.sellingPrice ?? 0),
    tax_rate: Number(p.tax_rate ?? p.taxRate ?? 0),
    status: String(p.status ?? "Active"),
    track_serial: Boolean(p.track_serial ?? p.trackSerial),
  };
}

export default function ProductCataloguePage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>(
    USE_SAMPLE_DATA ? SAMPLE_PRODUCTS : []
  );

  const [loading, setLoading] = useState(!USE_SAMPLE_DATA);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [tab, setTab] = useState<Tab>("All Products");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/products", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.error ||
            result?.message ||
            "Unable to load product catalogue."
        );
      }

      const apiProducts = Array.isArray(result)
        ? result
        : Array.isArray(result.products)
          ? result.products
          : Array.isArray(result.data)
            ? result.data
            : Array.isArray(result.items)
              ? result.items
              : [];

      setProducts(apiProducts.map(normalizeProduct));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load product catalogue."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!USE_SAMPLE_DATA) {
      void loadProducts();
    }
  }, []);

  // --------------------------------------------------
  // LIVE CATALOGUE COUNTS
  // Both KPI cards and Quick Stats use these values.
  // --------------------------------------------------

  const totalProducts = products.length;

  const activeProducts = products.filter(
    (p) => p.status.toLowerCase() === "active"
  ).length;

  const inactiveProducts = products.filter(
    (p) => p.status.toLowerCase() === "inactive"
  ).length;

  const categories = useMemo(
    () =>
      [...new Set(products.map((p) => p.category.trim()).filter(Boolean))].sort(),
    [products]
  );

  const categoryCount = categories.length;

  // --------------------------------------------------
  // FILTERED PRODUCT LIST
  // --------------------------------------------------

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        [
          product.sku,
          product.name,
          product.brand,
          product.category,
          product.barcode,
        ].some((value) => value.toLowerCase().includes(query));

      const matchesCategory =
        !category || product.category === category;

      const matchesTab =
        tab === "All Products" ||
        product.status.toLowerCase() === tab.toLowerCase();

      return matchesSearch && matchesCategory && matchesTab;
    });
  }, [products, search, category, tab]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // --------------------------------------------------
  // CSV EXPORT
  // --------------------------------------------------

  function exportCsv() {
    const headers = [
      "SKU",
      "Product Name",
      "Category",
      "Brand",
      "Barcode",
      "Selling Price",
      "Tax Rate",
      "Status",
      "Serial Tracking",
    ];

    const rows = filteredProducts.map((p) => [
      p.sku,
      p.name,
      p.category,
      p.brand,
      p.barcode,
      p.selling_price,
      p.tax_rate,
      p.status,
      p.track_serial ? "Yes" : "No",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "fortuna-product-catalogue.csv";
    link.click();

    URL.revokeObjectURL(url);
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
    description: "Unique categories",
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
              if (USE_SAMPLE_DATA) {
                setProducts(SAMPLE_PRODUCTS);
              } else {
                void loadProducts();
              }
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
              {filteredProducts.length} records found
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
                <option key={item} value={item}>
                  {item}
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
                          {product.status}
                        </span>
                      </td>

                      <td className="px-3 py-4 text-xs text-[#526575]">
                        {product.track_serial ? "Enabled" : "No"}
                      </td>

                      <td className="px-3 py-4">
                        <button
                          type="button"
                          onClick={() =>
                            // router.push(`/products/${product.id}`)
                            router.push(`/products/new`)
                          }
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
                {filteredProducts.length
                  ? (currentPage - 1) * pageSize + 1
                  : 0}
                –
                {Math.min(
                  currentPage * pageSize,
                  filteredProducts.length
                )}{" "}
                of {filteredProducts.length}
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
