
"use client";

import { useEffect, useRef, useState } from "react";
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
  Eye,
  Pencil,
  Trash2,
  X,
  Save,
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

type ProductForm = {
  sku: string;
  name: string;
  description: string;
  brand: string;
  categoryId: string;
  barcode: string;
  basePrice: string;
  sellingPrice: string;
  taxRate: string;
  uom: string;
  imageUrl: string;
  trackSerial: boolean;
  status: string;
};

const emptyProductForm: ProductForm = {
  sku: "",
  name: "",
  description: "",
  brand: "",
  categoryId: "",
  barcode: "",
  basePrice: "0",
  sellingPrice: "0",
  taxRate: "18",
  uom: "PCS",
  imageUrl: "",
  trackSerial: false,
  status: "active",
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

  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [modalMode, setModalMode] = useState<"view" | "edit" | null>(null);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProductForm);
  const [detailLoading, setDetailLoading] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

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
  // PRODUCT VIEW / EDIT / DELETE
  // --------------------------------------------------

  function closeProductModal() {
    if (savingProduct || deletingProduct) return;
    setModalMode(null);
    setSelectedProduct(null);
    setProductForm(emptyProductForm);
    setSelectedImage(null);
    setImagePreview("");
    if (imageInputRef.current) imageInputRef.current.value = "";
  }

  async function openProduct(product: Product, mode: "view" | "edit" = "view") {
    setDetailLoading(true);
    setError("");
    setSelectedProduct(product);
    setModalMode(mode);

    try {
      const response = await fetch(`/api/backend/products/${encodeURIComponent(product.id)}`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || "Unable to load product details.");
      }

      const payload = result?.data?.product ?? result?.data ?? result?.product ?? result;
      const item = payload?.product ?? payload;

      setSelectedProduct(item);
      setSelectedImage(null);
      setImagePreview("");
      if (imageInputRef.current) imageInputRef.current.value = "";
      setProductForm({
        sku: String(item?.sku ?? ""),
        name: String(item?.name ?? item?.product_name ?? ""),
        description: String(item?.description ?? ""),
        brand: String(item?.brand ?? ""),
        categoryId: String(item?.category_id ?? item?.categoryId ?? item?.category?.id ?? ""),
        barcode: String(item?.barcode ?? ""),
        basePrice: String(item?.base_price ?? item?.basePrice ?? 0),
        sellingPrice: String(item?.selling_price ?? item?.sellingPrice ?? 0),
        taxRate: String(item?.tax_rate ?? item?.taxRate ?? 18),
        uom: String(item?.uom ?? "PCS"),
        imageUrl: String(item?.image_url ?? item?.imageUrl ?? ""),
        trackSerial: Boolean(item?.track_serial ?? item?.trackSerial),
        status: String(item?.status ?? "active").toLowerCase(),
      });
    } catch (err) {
      setModalMode(null);
      setSelectedProduct(null);
      setError(err instanceof Error ? err.message : "Unable to load product details.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function saveProduct() {
    if (!selectedProduct?.id) return;
    if (!productForm.sku.trim() || !productForm.name.trim()) {
      setError("SKU and Product Name are required.");
      return;
    }

    setSavingProduct(true);
    setError("");

    try {
      let imageUrl = productForm.imageUrl.trim();

      // Upload a replacement image only when the user selects a new file.
      if (selectedImage) {
        const body = new FormData();
        body.append("image", selectedImage);
        setUploadingImage(true);

        try {
          const uploadResponse = await fetch("/api/backend/products/upload-image", {
            method: "POST",
            credentials: "same-origin",
            body,
          });
          const uploadResult = await uploadResponse.json();
          if (!uploadResponse.ok || uploadResult?.success === false) {
            throw new Error(uploadResult?.message || "Product image upload failed.");
          }
          const uploadedUrl = uploadResult?.data?.imageUrl ?? uploadResult?.imageUrl;
          if (!uploadedUrl || typeof uploadedUrl !== "string") {
            throw new Error("Image upload response did not contain imageUrl.");
          }
          imageUrl = uploadedUrl;
        } finally {
          setUploadingImage(false);
        }
      }

      const response = await fetch(`/api/backend/products/${encodeURIComponent(selectedProduct.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          sku: productForm.sku.trim(),
          name: productForm.name.trim(),
          description: productForm.description.trim(),
          brand: productForm.brand.trim(),
          categoryId: productForm.categoryId || null,
          barcode: productForm.barcode.trim(),
          basePrice: Number(productForm.basePrice || 0),
          sellingPrice: Number(productForm.sellingPrice || 0),
          taxRate: Number(productForm.taxRate || 0),
          uom: productForm.uom.trim() || "PCS",
          imageUrl,
          trackSerial: productForm.trackSerial,
          status: productForm.status,
        }),
      });
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || "Unable to update product.");
      }

      setModalMode(null);
      setSelectedProduct(null);
      setProductForm(emptyProductForm);
      setSelectedImage(null);
      setImagePreview("");
      if (imageInputRef.current) imageInputRef.current.value = "";
      setRefreshKey((current) => current + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update product.");
    } finally {
      setSavingProduct(false);
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Delete product "${product.name}" (SKU: ${product.sku})? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingProduct(true);
    setError("");

    try {
      const response = await fetch(`/api/backend/products/${encodeURIComponent(product.id)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || "Unable to delete product.");
      }

      if (selectedProduct?.id === product.id) {
        setModalMode(null);
        setSelectedProduct(null);
      }
      setRefreshKey((current) => current + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete product.");
    } finally {
      setDeletingProduct(false);
    }
  }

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
    <main className="product-catalogue-page space-y-4 text-[#263746]">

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
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            title="View product"
                            onClick={() => void openProduct(product, "view")}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#005F99] transition hover:text-[#C8102E]"
                          >
                            <Eye size={14} /> View
                          </button>
                          <button
                            type="button"
                            title="Edit product"
                            onClick={() => void openProduct(product, "edit")}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#16834A] transition hover:text-[#005F99]"
                          >
                            <Pencil size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            title="Delete product"
                            disabled={deletingProduct}
                            onClick={() => void deleteProduct(product)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#C8102E] transition hover:text-[#970C23] disabled:opacity-50"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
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

      {/* PRODUCT DETAILS / EDIT MODAL */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B3A]/55 p-3 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeProductModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-xl border border-[#D7E0E8] bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-[#E3E9EE] bg-[#FFF8F9] px-5 py-4">
              <div>
                <h2 id="product-modal-title" className="text-base font-bold text-[#4A1F2A]">
                  {modalMode === "view" ? "Product Details" : "Edit Product"}
                </h2>
                <p className="mt-1 text-[11px] text-[#71808D]">
                  {selectedProduct?.sku || "Product"} · Fortuna Product Catalogue
                </p>
              </div>
              <button
                type="button"
                onClick={closeProductModal}
                disabled={savingProduct || deletingProduct}
                className="rounded-md p-2 text-[#687987] transition hover:bg-[#FCE8EC] hover:text-[#C8102E] disabled:opacity-50"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </header>

            <div className="max-h-[calc(92vh-138px)] overflow-y-auto p-5">
              {detailLoading ? (
                <div className="py-14 text-center text-sm text-[#71808D]">Loading product details...</div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-lg border border-[#E3E9EE] bg-[#FAFBFC] p-4">
                    <p className="mb-2 text-xs font-semibold text-[#526575]">Product Image</p>
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#D7E0E8] bg-white">
                        {imagePreview || productForm.imageUrl ? (
                          <img
                            src={imagePreview || productForm.imageUrl}
                            alt={productForm.name || "Product image"}
                            className="h-full w-full object-contain p-2"
                            onError={(event) => { event.currentTarget.style.display = "none"; }}
                          />
                        ) : (
                          <span className="px-2 text-center text-[11px] text-[#9AA8B5]">No product image</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {modalMode === "edit" ? (
                          <>
                            <input
                              ref={imageInputRef}
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (!file) return;
                                if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                                  setError("Choose a JPG, PNG or WebP image.");
                                  event.target.value = "";
                                  return;
                                }
                                if (file.size > 5 * 1024 * 1024) {
                                  setError("Image size must be 5 MB or less.");
                                  event.target.value = "";
                                  return;
                                }
                                setError("");
                                setSelectedImage(file);
                                setImagePreview(URL.createObjectURL(file));
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => imageInputRef.current?.click()}
                              className="inline-flex h-9 items-center gap-2 rounded-md bg-[#005F99] px-3.5 text-xs font-semibold text-white hover:bg-[#004C7A]"
                              disabled={savingProduct || uploadingImage}
                            >
                              <Package size={14} /> {selectedImage ? "Change Selected Image" : "Upload New Image"}
                            </button>
                            <p className="mt-2 text-[11px] text-[#71808D]">JPG, PNG or WebP · Maximum 5 MB. New image uploads to Cloudinary when you save changes.</p>
                            {selectedImage && <p className="mt-1 break-all text-[11px] font-semibold text-[#005F99]">Selected: {selectedImage.name}</p>}
                            {productForm.imageUrl && <p className="mt-1 break-all text-[10px] text-[#8795A1]">Current URL: {productForm.imageUrl}</p>}
                          </>
                        ) : (
                          <p className="break-all text-[11px] text-[#71808D]">Product image preview</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#526575]">
                    SKU *
                    <input className={`${field} mt-1`} value={productForm.sku} readOnly={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, sku: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-semibold text-[#526575]">
                    Product Name *
                    <input className={`${field} mt-1`} value={productForm.name} readOnly={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, name: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-semibold text-[#526575]">
                    Category
                    <select className={`${field} mt-1`} value={productForm.categoryId} disabled={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, categoryId: e.target.value }))}>
                      <option value="">Select category</option>
                      {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-[#526575]">
                    Brand
                    <input className={`${field} mt-1`} value={productForm.brand} readOnly={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, brand: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-semibold text-[#526575]">
                    Barcode
                    <input className={`${field} mt-1`} value={productForm.barcode} readOnly={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, barcode: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-semibold text-[#526575]">
                    UOM
                    <input className={`${field} mt-1`} value={productForm.uom} readOnly={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, uom: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-semibold text-[#526575]">
                    Base Price
                    <input type="number" min="0" step="0.01" className={`${field} mt-1`} value={productForm.basePrice} readOnly={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, basePrice: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-semibold text-[#526575]">
                    Selling Price
                    <input type="number" min="0" step="0.01" className={`${field} mt-1`} value={productForm.sellingPrice} readOnly={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, sellingPrice: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-semibold text-[#526575]">
                    Tax Rate (%)
                    <input type="number" min="0" step="0.01" className={`${field} mt-1`} value={productForm.taxRate} readOnly={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, taxRate: e.target.value }))} />
                  </label>
                  <label className="block text-xs font-semibold text-[#526575]">
                    Status
                    <select className={`${field} mt-1`} value={productForm.status} disabled={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, status: e.target.value }))}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="draft">Draft</option>
                    </select>
                  </label>
                  {modalMode === "view" && productForm.imageUrl && (
                    <div className="text-xs text-[#526575] sm:col-span-2">
                      Image URL
                      <p className="mt-1 break-all rounded-md border border-[#E3E9EE] bg-[#F8FAFC] px-3 py-2 text-[10px] font-normal text-[#71808D]">{productForm.imageUrl}</p>
                    </div>
                  )}
                  <label className="block text-xs font-semibold text-[#526575] sm:col-span-2">
                    Description
                    <textarea
                      rows={3}
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#263746] outline-none focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10 read-only:bg-[#F8FAFC]"
                      value={productForm.description}
                      readOnly={modalMode === "view"}
                      onChange={(e) => setProductForm((v) => ({ ...v, description: e.target.value }))}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#526575] sm:col-span-2">
                    <input type="checkbox" checked={productForm.trackSerial} disabled={modalMode === "view"} onChange={(e) => setProductForm((v) => ({ ...v, trackSerial: e.target.checked }))} className="h-4 w-4 accent-[#C8102E]" />
                    Track serial numbers
                  </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-[#D7E0E8] bg-white p-3">
                      <p className="text-[11px] text-[#71808D]">Base Price</p>
                      <p className="mt-1 text-base font-bold text-[#4A1F2A]">{money(Number(productForm.basePrice || 0))}</p>
                    </div>
                    <div className="rounded-lg border border-[#D7E0E8] bg-white p-3">
                      <p className="text-[11px] text-[#71808D]">Selling Price</p>
                      <p className="mt-1 text-base font-bold text-[#4A1F2A]">{money(Number(productForm.sellingPrice || 0))}</p>
                    </div>
                    <div className="rounded-lg border border-[#D7E0E8] bg-white p-3">
                      <p className="text-[11px] text-[#71808D]">GST Amount ({Number(productForm.taxRate || 0)}%)</p>
                      <p className="mt-1 text-base font-bold text-[#4A1F2A]">{money(Number(productForm.sellingPrice || 0) * Number(productForm.taxRate || 0) / 100)}</p>
                    </div>
                    <div className="rounded-lg border border-[#C8102E]/25 bg-[#FFF6F7] p-3">
                      <p className="text-[11px] font-semibold text-[#A90D27]">Final Price (Incl. GST)</p>
                      <p className="mt-1 text-base font-bold text-[#C8102E]">{money(Number(productForm.sellingPrice || 0) * (1 + Number(productForm.taxRate || 0) / 100))}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <footer className="flex flex-wrap justify-end gap-2 border-t border-[#E3E9EE] bg-[#FAFBFC] px-5 py-3">
              <button
                type="button"
                onClick={closeProductModal}
                disabled={savingProduct || deletingProduct}
                className="h-9 rounded-md border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#526575] hover:bg-[#F1F5F8] disabled:opacity-50"
              >
                Close
              </button>
              {modalMode === "edit" && (
                <button
                  type="button"
                  onClick={() => void saveProduct()}
                  disabled={detailLoading || savingProduct || deletingProduct || uploadingImage}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#C8102E] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#A90D27] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={14} />
                  {uploadingImage ? "Uploading Image..." : savingProduct ? "Saving..." : "Save Changes"}
                </button>
              )}
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
