
"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface ProductFormData {
  product_code: string;
  product_name: string;
  category: string;
  brand: string;
  description: string;
  unit_price: string;
  mrp: string;
  selling_price: string;
  uom: string;
  sku: string;
  barcode: string;
  tax_rate: string;
  status: string;
  image_urls: string;
}

const initialForm: ProductFormData = {
  product_code: "",
  product_name: "",
  category: "",
  brand: "",
  description: "",
  unit_price: "",
  mrp: "",
  selling_price: "",
  uom: "",
  sku: "",
  barcode: "",
  tax_rate: "",
  status: "Active",
  image_urls: "",
};

function ProductFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const productId = searchParams.get("id");
  const isEdit = Boolean(productId);

  const [form, setForm] = useState<ProductFormData>(initialForm);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (productId) {
      loadProduct(productId);
    }
  }, [productId]);

  const loadProduct = async (id: string) => {
    if (!API_URL) {
      setError("API URL is not configured.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/products/${id}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load product.");
      }

      const product = result.data ?? result.product ?? result;

      setForm({
        product_code: product.product_code ?? "",
        product_name: product.product_name ?? "",
        category: product.category ?? "",
        brand: product.brand ?? "",
        description: product.description ?? "",
        unit_price: product.unit_price?.toString() ?? "",
        mrp: product.mrp?.toString() ?? "",
        selling_price: product.selling_price?.toString() ?? "",
        uom: product.uom ?? "",
        sku: product.sku ?? "",
        barcode: product.barcode ?? "",
        tax_rate: product.tax_rate?.toString() ?? "",
        status: product.status ?? "Active",
        image_urls: Array.isArray(product.image_urls)
          ? product.image_urls.join("\n")
          : typeof product.image_urls === "string"
            ? product.image_urls
            : "",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load product."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!API_URL) {
      setError("API URL is not configured.");
      return;
    }

    if (!form.product_code.trim() || !form.product_name.trim()) {
      setError("Product Code and Product Name are required.");
      return;
    }

    const payload = {
      ...form,
      unit_price: Number(form.unit_price || 0),
      mrp: Number(form.mrp || 0),
      selling_price: Number(form.selling_price || 0),
      tax_rate: Number(form.tax_rate || 0),
      image_urls: form.image_urls
        .split("\n")
        .map((url) => url.trim())
        .filter(Boolean),
    };

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        isEdit
          ? `${API_URL}/api/products/${productId}`
          : `${API_URL}/api/products`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || "Unable to save product.");
      }

      // Redirect only after successful API save/update.
      router.replace("/products");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-[#005F99] focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

  const labelClass =
    "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

  const sectionClass =
    "rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900";

  if (loading) {
    return (
      <div className="py-16 text-center text-gray-500">
        Loading product details...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
            {isEdit ? "Edit Product" : "Add Product"}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage product information, images and pricing details.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/products")}
          className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
        >
          Back to Products
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Basic Information */}
        <section className={sectionClass}>
          <div className="mb-5 border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="font-semibold text-gray-800 dark:text-white">
              1. Basic Information
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Enter the primary product details.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={labelClass}>
                Product Code <span className="text-red-500">*</span>
              </label>
              <input
                name="product_code"
                value={form.product_code}
                onChange={handleChange}
                required
                placeholder="e.g. PROD-001"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                name="product_name"
                value={form.product_name}
                onChange={handleChange}
                required
                placeholder="Enter product name"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Category</label>
              <input
                name="category"
                value={form.category}
                onChange={handleChange}
                placeholder="Enter category"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Brand</label>
              <input
                name="brand"
                value={form.brand}
                onChange={handleChange}
                placeholder="Enter brand"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>SKU</label>
              <input
                name="sku"
                value={form.sku}
                onChange={handleChange}
                placeholder="Enter SKU"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Barcode</label>
              <input
                name="barcode"
                value={form.barcode}
                onChange={handleChange}
                placeholder="Enter barcode"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-5">
            <label className={labelClass}>Product Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              placeholder="Enter product description..."
              className={inputClass}
            />
          </div>
        </section>

        {/* 2. Product Images */}
        <section className={sectionClass}>
          <div className="mb-5 border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="font-semibold text-gray-800 dark:text-white">
              2. Product Images
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Add image URLs, one URL per line.
            </p>
          </div>

          <label className={labelClass}>Product Image URLs</label>
          <textarea
            name="image_urls"
            value={form.image_urls}
            onChange={handleChange}
            rows={4}
            placeholder={
              "https://example.com/product-image-1.jpg\nhttps://example.com/product-image-2.jpg"
            }
            className={inputClass}
          />

          <p className="mt-2 text-xs text-gray-500">
            File upload integration can be connected when the backend upload
            API is available.
          </p>
        </section>

        {/* 3. Pricing */}
        <section className={sectionClass}>
          <div className="mb-5 border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="font-semibold text-gray-800 dark:text-white">
              3. Pricing Information
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Configure product prices and applicable tax.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={labelClass}>MRP</label>
              <input
                type="number"
                min="0"
                step="0.01"
                name="mrp"
                value={form.mrp}
                onChange={handleChange}
                placeholder="0.00"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Selling Price</label>
              <input
                type="number"
                min="0"
                step="0.01"
                name="selling_price"
                value={form.selling_price}
                onChange={handleChange}
                placeholder="0.00"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Unit Price</label>
              <input
                type="number"
                min="0"
                step="0.01"
                name="unit_price"
                value={form.unit_price}
                onChange={handleChange}
                placeholder="0.00"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Tax / GST (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                name="tax_rate"
                value={form.tax_rate}
                onChange={handleChange}
                placeholder="e.g. 18"
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* 4. Product Details */}
        <section className={sectionClass}>
          <div className="mb-5 border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="font-semibold text-gray-800 dark:text-white">
              4. Product Details
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className={labelClass}>
                Unit of Measurement (UOM)
              </label>
              <input
                name="uom"
                value={form.uom}
                onChange={handleChange}
                placeholder="e.g. PCS, BOX, CASE"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Product Status</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </section>

        {/* Form Actions */}
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => router.push("/products")}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#C8102E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#a50d25] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : isEdit
                ? "Update Product"
                : "Save Product"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ProductFormPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-gray-500">
          Loading product form...
        </div>
      }
    >
      <ProductFormContent />
    </Suspense>
  );
}
