
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

interface Product {
  id: string | number;
  product_code?: string;
  product_name?: string;
  category?: string;
  brand?: string;
  unit_price?: number | string;
  status?: string;
  description?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function ProductCataloguePage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const fetchProducts = useCallback(async () => {
    if (!API_URL) {
      setError("API URL is not configured. Check NEXT_PUBLIC_API_URL.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/products`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load products.");
      }

      const rows = Array.isArray(result)
        ? result
        : Array.isArray(result.data)
          ? result.data
          : Array.isArray(result.products)
            ? result.products
            : [];

      setProducts(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        !searchText ||
        (product.product_code || "").toLowerCase().includes(searchText) ||
        (product.product_name || "").toLowerCase().includes(searchText) ||
        (product.brand || "").toLowerCase().includes(searchText);

      const matchesCategory =
        !categoryFilter || product.category === categoryFilter;

      const matchesStatus =
        !statusFilter ||
        (product.status || "").toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));

  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const categories = Array.from(
    new Set(products.map((product) => product.category).filter(Boolean))
  ) as string[];

  const activeCount = products.filter(
    (product) => (product.status || "").toLowerCase() === "active"
  ).length;

  const inactiveCount = products.filter(
    (product) => (product.status || "").toLowerCase() === "inactive"
  ).length;

  const handleDelete = async (product: Product) => {
    if (!API_URL) {
      setError("API URL is not configured.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.product_name || "this product"}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/api/products/${product.id}`,
        { method: "DELETE" }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete product.");
      }

      await fetchProducts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete product."
      );
    }
  };

  const handleExport = () => {
    const headers = [
      "Product Code",
      "Product Name",
      "Category",
      "Brand",
      "Unit Price",
      "Status",
    ];

    const rows = filteredProducts.map((product) => [
      product.product_code || "",
      product.product_name || "",
      product.category || "",
      product.brand || "",
      product.unit_price ?? "",
      product.status || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "product-catalogue.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const cardClass =
    "rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900";

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-[#005F99] focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
            Product Catalogue
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage products, categories, brands and catalogue information.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchProducts}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
          >
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-700"
          >
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => router.push("/products/new")}
            className="rounded-lg bg-[#005F99] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#004c7a]"
          >
            + Add Product
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={cardClass}>
          <p className="text-sm text-gray-500">Total Products</p>
          <p className="mt-2 text-2xl font-semibold text-gray-800 dark:text-white">
            {products.length}
          </p>
        </div>

        <div className={cardClass}>
          <p className="text-sm text-gray-500">Active Products</p>
          <p className="mt-2 text-2xl font-semibold text-green-600">
            {activeCount}
          </p>
        </div>

        <div className={cardClass}>
          <p className="text-sm text-gray-500">Inactive Products</p>
          <p className="mt-2 text-2xl font-semibold text-gray-500">
            {inactiveCount}
          </p>
        </div>
      </div>

      {/* Product Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-5 dark:border-gray-800">
          <div>
            <h2 className="font-semibold text-gray-800 dark:text-white">
              Products
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {filteredProducts.length} product(s) found
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 border-b border-gray-200 p-5 md:grid-cols-3 dark:border-gray-800">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search code, product name or brand..."
            className={inputClass}
          />

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={inputClass}
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={inputClass}
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800">
              <tr>
                <th className="px-5 py-4 font-semibold">Product Code</th>
                <th className="px-5 py-4 font-semibold">Product Name</th>
                <th className="px-5 py-4 font-semibold">Category</th>
                <th className="px-5 py-4 font-semibold">Brand</th>
                <th className="px-5 py-4 text-right font-semibold">
                  Unit Price
                </th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 text-center font-semibold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Loading products...
                  </td>
                </tr>
              ) : paginatedProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No products found.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  >
                    <td className="px-5 py-4 font-medium text-gray-700 dark:text-gray-300">
                      {product.product_code || "-"}
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-800 dark:text-white">
                      {product.product_name || "-"}
                    </td>

                    <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
                      {product.category || "-"}
                    </td>

                    <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
                      {product.brand || "-"}
                    </td>

                    <td className="px-5 py-4 text-right text-gray-700 dark:text-gray-300">
                      {product.unit_price != null
                        ? Number(product.unit_price).toLocaleString("en-IN", {
                            style: "currency",
                            currency: "INR",
                          })
                        : "-"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          (product.status || "").toLowerCase() === "active"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {product.status || "Unknown"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/products/new?id=${product.id}`)
                          }
                          className="font-medium text-[#005F99] hover:underline"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          className="font-medium text-red-600 hover:underline"
                        >
                          Delete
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-5 py-4 dark:border-gray-800">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>Rows per page</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded-md border border-gray-300 bg-white px-2 py-1.5 dark:border-gray-700 dark:bg-gray-900"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
            <span>
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((page) => page - 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 disabled:opacity-40 dark:border-gray-700"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((page) => page + 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 disabled:opacity-40 dark:border-gray-700"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
