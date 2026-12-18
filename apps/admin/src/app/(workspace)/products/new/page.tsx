"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle, ArrowLeft, ArrowRight, Barcode, Check, CircleDollarSign,
  ImagePlus, Info, Package, Save, ShieldCheck, Trash2, UploadCloud, X,
} from "lucide-react";

type Category = {
  id: string;
  name: string;
  status?: string;
};

type FormState = {
  sku: string;
  name: string;
  description: string;
  categoryId: string;
  brand: string;
  barcode: string;
  basePrice: string;
  sellingPrice: string;
  taxRate: string;
  uom: string;
  status: "active" | "inactive" | "draft";
  trackSerial: boolean;
};

type Tab = "Basic Info" | "Pricing & Tracking" | "Review";

const initial: FormState = {
  sku: "",
  name: "",
  description: "",
  categoryId: "",
  brand: "",
  barcode: "",
  basePrice: "",
  sellingPrice: "",
  taxRate: "18",
  uom: "EA",
  status: "active",
  trackSerial: false,
};

const field =
  "h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#263746] outline-none placeholder:text-[#9AA8B5] focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10";
const label = "mb-1.5 block text-xs font-semibold text-[#34495A]";
const card = "rounded-xl border border-[#D7E0E8] bg-white shadow-sm";
const rates = [0, 5, 12, 18, 28];

const currency = (v: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(v) ? v : 0);

function getErrorMessage(result: any, fallback: string) {
  return (
    result?.message ||
    result?.error ||
    result?.errors?.[0]?.message ||
    fallback
  );
}

function getCategories(payload: any): Category[] {
  const candidates = [
    payload?.data?.categories,
    payload?.data?.items,
    payload?.categories,
    payload?.items,
    payload?.data,
  ];
  const rows = candidates.find(Array.isArray) ?? [];
  return rows
    .filter((item: any) => item && (item.id || item.category_id))
    .map((item: any) => ({
      id: String(item.id ?? item.category_id),
      name: String(item.name ?? item.category_name ?? item.category ?? ""),
      status: String(item.status ?? "active").toLowerCase(),
    }))
    .filter((item: Category) => item.name);
}

export default function NewProductPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormState>(initial);
  const [tab, setTab] = useState<Tab>("Basic Info");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      setCategoriesLoading(true);
      setCategoriesError("");
      try {
        const response = await fetch("/api/backend/categories?limit=100&page=1", {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        });
        const result = await response.json();
        if (!response.ok || result?.success === false) {
          throw new Error(getErrorMessage(result, "Unable to load categories."));
        }
        if (!cancelled) {
          setCategories(getCategories(result));
        }
      } catch (err) {
        if (!cancelled) {
          setCategoriesError(
            err instanceof Error ? err.message : "Unable to load categories."
          );
        }
      } finally {
        if (!cancelled) setCategoriesLoading(false);
      }
    }

    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const basePrice = Number(form.basePrice || 0);
  const price = Number(form.sellingPrice || 0);
  const tax = Number(form.taxRate || 0);
  const taxAmount = (price * tax) / 100;
  const selectedCategory = categories.find((item) => item.id === form.categoryId);

  function chooseImage(file?: File) {
    setError("");
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or less.");
      return;
    }

    setSelectedImage(file);
    setImageUrl("");
    setImagePreview(URL.createObjectURL(file));
  }

  function removeImage() {
    setSelectedImage(null);
    setImageUrl("");
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function validate() {
    if (!form.sku.trim()) return "SKU is required.";
    if (form.sku.trim().length > 64) return "SKU must be 64 characters or fewer.";
    if (!form.name.trim()) return "Product Name is required.";
    if (form.name.trim().length > 200) return "Product Name must be 200 characters or fewer.";
    if (form.basePrice && (!Number.isFinite(basePrice) || basePrice < 0)) {
      return "Enter a valid non-negative base price.";
    }
    if (!form.sellingPrice || !Number.isFinite(price) || price < 0) {
      return "Enter a valid non-negative selling price.";
    }
    if (!rates.includes(tax)) return "Select a supported GST rate.";
    if (!form.uom.trim()) return "Unit of Measure is required.";
    return "";
  }

  async function uploadImageIfNeeded(): Promise<string> {
    if (!selectedImage) return imageUrl;

    const body = new FormData();
    body.append("image", selectedImage);

    setUploading(true);
    try {
      const response = await fetch("/api/backend/products/upload-image", {
        method: "POST",
        credentials: "same-origin",
        body,
      });
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(getErrorMessage(result, "Product image upload failed."));
      }

      const uploadedUrl = result?.data?.imageUrl ?? result?.imageUrl;
      if (!uploadedUrl || typeof uploadedUrl !== "string") {
        throw new Error("Image upload succeeded but the response did not contain imageUrl.");
      }
      setImageUrl(uploadedUrl);
      return uploadedUrl;
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const issue = validate();
    if (issue) {
      setError(issue);
      setTab(
        !form.sku.trim() || !form.name.trim()
          ? "Basic Info"
          : "Pricing & Tracking"
      );
      return;
    }

    setSaving(true);
    try {
      const uploadedImageUrl = await uploadImageIfNeeded();

      const response = await fetch("/api/backend/products", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: form.sku.trim(),
          name: form.name.trim(),
          description: form.description.trim(),
          brand: form.brand.trim(),
          categoryId: form.categoryId || null,
          barcode: form.barcode.trim(),
          basePrice: form.basePrice === "" ? price : basePrice,
          sellingPrice: price,
          taxRate: tax,
          uom: form.uom.trim(),
          imageUrl: uploadedImageUrl || null,
          trackSerial: form.trackSerial,
          status: form.status,
        }),
      });

      const result = await response.json();
      if (!response.ok || result?.success === false) {
        throw new Error(getErrorMessage(result, "Unable to save product."));
      }

      router.replace("/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save product.");
    } finally {
      setSaving(false);
    }
  }

  const tabs: { label: Tab; number: string }[] = [
    { label: "Basic Info", number: "1" },
    { label: "Pricing & Tracking", number: "2" },
    { label: "Review", number: "3" },
  ];

  return (
    <main className="space-y-4 text-[#263746]">
      {/* PAGE HEADER */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-medium text-[#8A5360]">
            Home › Catalogue › Products › Create
          </div>
          <h1 className="mt-1 text-xl font-bold text-[#4A1F2A]">
            Product Creation
          </h1>
          <p className="mt-1 text-xs text-[#687987]">
            Create a product in the central catalogue.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/products")}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold hover:border-[#C8102E] hover:bg-[#FFF5F6] hover:text-[#C8102E]"
        >
          <ArrowLeft size={14} /> Back to Products
        </button>
      </header>

      {/* FORM INTRO CARD */}
      <section className={`${card} px-5 py-4`}>
        <h2 className="text-base font-bold text-[#4A1F2A]">Create Product</h2>
        <p className="mt-1 text-[11px] text-[#71808D]">
          Step 1: Basic Info → Step 2: Pricing & Tracking → Step 3: Review & Save.
        </p>
        <p className="mt-1 text-[11px] font-semibold text-[#C8102E]">
          Note: SKU and Product Name are mandatory.
        </p>
      </section>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <AlertCircle size={16} />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}

      <form onSubmit={submit} className={card}>
        {/* SIMS HORIZONTAL TABS */}
        <div className="flex flex-wrap items-center gap-1 border-b border-[#DCE4EA] px-4 py-3">
          {tabs.map((item) => {
            const selected = tab === item.label;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setError("");
                  setTab(item.label);
                }}
                aria-pressed={selected}
                className={`inline-flex items-center gap-2 rounded-md border px-4 py-2.5 text-xs font-bold transition-all ${
                  selected
                    ? "border-[#C8102E] bg-[#C8102E] text-white shadow-sm"
                    : "border-transparent bg-white text-[#68434C] hover:border-[#F0C3CC] hover:bg-[#FFF1F3] hover:text-[#C8102E]"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                    selected ? "bg-white/20 text-white" : "bg-[#F1F3F5] text-[#657583]"
                  }`}
                >
                  {item.number}
                </span>
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="p-5 md:p-6">
          {/* TAB 1: BASIC INFO */}
          {tab === "Basic Info" && (
            <section className="space-y-5">
              <div className="border-b border-[#E5EBF0] pb-3">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#4A1F2A]">
                  <Package size={17} className="text-[#C8102E]" />
                  Basic Information
                </h3>
                <p className="mt-1 text-[11px] text-[#71808D]">
                  Enter the primary product identity and classification.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                <div>
                  <label className={label}>
                    SKU <span className="text-[#C8102E]">*</span>
                  </label>
                  <input
                    required
                    maxLength={64}
                    value={form.sku}
                    onChange={(e) => update("sku", e.target.value.toUpperCase())}
                    placeholder="e.g. PEP-500ML"
                    className={field}
                  />
                </div>

                <div>
                  <label className={label}>
                    Product Name <span className="text-[#C8102E]">*</span>
                  </label>
                  <input
                    required
                    maxLength={200}
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    placeholder="Enter product name"
                    className={field}
                  />
                </div>

                <div>
                  <label className={label}>Category</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => update("categoryId", e.target.value)}
                    className={field}
                    disabled={categoriesLoading}
                  >
                    <option value="">
                      {categoriesLoading ? "Loading categories..." : "Select category"}
                    </option>
                    {categories
                      .filter((item) => item.status === "active")
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                  </select>
                  {categoriesError && (
                    <p className="mt-1 text-[10px] text-red-600">{categoriesError}</p>
                  )}
                </div>

                <div>
                  <label className={label}>Brand</label>
                  <input
                    value={form.brand}
                    onChange={(e) => update("brand", e.target.value)}
                    placeholder="Enter brand name"
                    className={field}
                  />
                </div>

                <div>
                  <label className={label}>Barcode</label>
                  <div className="relative">
                    <Barcode
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A98A4]"
                    />
                    <input
                      value={form.barcode}
                      onChange={(e) => update("barcode", e.target.value)}
                      placeholder="Enter barcode"
                      className={`${field} pl-9`}
                    />
                  </div>
                </div>

                <div>
                  <label className={label}>Unit of Measure (UOM)</label>
                  <input
                    maxLength={30}
                    value={form.uom}
                    onChange={(e) => update("uom", e.target.value.toUpperCase())}
                    placeholder="e.g. EA, PCS, KG, LTR"
                    className={field}
                  />
                </div>
              </div>

              <div>
                <label className={label}>Product Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  placeholder="Enter product description"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#263746] outline-none placeholder:text-[#9AA8B5] focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10"
                />
              </div>

              {/* PRODUCT IMAGE UPLOAD */}
              <div className="space-y-2">
                <div>
                  <label className={label}>Product Image</label>
                  <p className="text-[11px] text-[#71808D]">
                    JPG, PNG or WebP · Maximum 5 MB. Image is uploaded to Cloudinary when you save the product.
                  </p>
                </div>

                <div className="flex flex-col gap-4 rounded-lg border border-dashed border-[#B9C9D5] bg-[#FAFBFC] p-4 sm:flex-row sm:items-center">
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#D7E0E8] bg-white">
                    {imagePreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imagePreview} alt="Product preview" className="h-full w-full object-contain" />
                    ) : (
                      <div className="text-center text-[#9AA8B5]">
                        <ImagePlus size={27} className="mx-auto mb-1" />
                        <span className="text-[10px]">Image preview</span>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => chooseImage(e.target.files?.[0])}
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex h-9 items-center gap-2 rounded-md bg-[#005F99] px-3.5 text-xs font-semibold text-white hover:bg-[#004C7A]"
                      >
                        <UploadCloud size={14} />
                        {selectedImage ? "Change Image" : "Choose Image"}
                      </button>
                      {imagePreview && (
                        <button
                          type="button"
                          onClick={removeImage}
                          className="inline-flex h-9 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#A92D45] hover:bg-[#FFF5F6]"
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      )}
                    </div>
                    <p className="mt-2 break-all text-[11px] text-[#71808D]">
                      {selectedImage?.name || (imageUrl ? "Image uploaded" : "No image selected")}
                    </p>
                    {imageUrl && !selectedImage && (
                      <p className="mt-1 text-[10px] font-semibold text-green-700">
                        Image uploaded successfully.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#D9E5ED] bg-[#F2F7FA] p-3 text-[11px] text-[#536B7B]">
                <Info size={14} className="mr-2 inline text-[#005F99]" />
                SKU and Product Name are mandatory. SKU must be unique within your tenant.
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setTab("Pricing & Tracking");
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#005F99] px-4 text-xs font-semibold text-white hover:bg-[#004C7A]"
                >
                  Next: Pricing & Tracking <ArrowRight size={14} />
                </button>
              </div>
            </section>
          )}

          {/* TAB 2: PRICING & TRACKING */}
          {tab === "Pricing & Tracking" && (
            <section className="space-y-5">
              <div className="border-b border-[#E5EBF0] pb-3">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#4A1F2A]">
                  <CircleDollarSign size={17} className="text-[#C8102E]" />
                  Pricing & Tracking
                </h3>
                <p className="mt-1 text-[11px] text-[#71808D]">
                  Configure base price, selling price, GST and inventory tracking.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                <div>
                  <label className={label}>Base Price (INR)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.basePrice}
                    onChange={(e) => update("basePrice", e.target.value)}
                    placeholder="Leave blank to use selling price"
                    className={field}
                  />
                </div>
                <div>
                  <label className={label}>
                    Selling Price (INR) <span className="text-[#C8102E]">*</span>
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.sellingPrice}
                    onChange={(e) => update("sellingPrice", e.target.value)}
                    placeholder="0.00"
                    className={field}
                  />
                </div>
                <div>
                  <label className={label}>Tax / GST Rate</label>
                  <select
                    value={form.taxRate}
                    onChange={(e) => update("taxRate", e.target.value)}
                    className={field}
                  >
                    {rates.map((rate) => (
                      <option key={rate} value={rate}>{rate}%</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={label}>Product Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => update("status", e.target.value as FormState["status"])}
                    className={field}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D7E0E8] bg-[#FAFBFC] p-4">
                <div>
                  <p className="text-xs font-bold text-[#3F2931]">Serial Number Tracking</p>
                  <p className="mt-1 text-[11px] text-[#71808D]">
                    Enable serial-level tracking for this product.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.trackSerial}
                    onChange={(e) => update("trackSerial", e.target.checked)}
                    className="h-4 w-4 accent-[#C8102E]"
                  />
                  Track serial numbers
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  ["Base Price", currency(form.basePrice === "" ? price : basePrice)],
                  ["GST Amount", currency(taxAmount)],
                  ["Price + GST", currency(price + taxAmount)],
                ].map(([title, value]) => (
                  <div key={title} className="rounded-lg border border-[#E0E7ED] p-3">
                    <p className="text-[11px] text-[#71808D]">{title}</p>
                    <p className="mt-1 text-lg font-bold text-[#3F2931]">{value}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setTab("Basic Info")}
                  className="h-9 rounded-md border border-[#CBD5E1] px-4 text-xs font-semibold hover:border-[#C8102E] hover:bg-[#FFF5F6] hover:text-[#C8102E]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const issue = validate();
                    if (issue) {
                      setError(issue);
                      return;
                    }
                    setError("");
                    setTab("Review");
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#005F99] px-4 text-xs font-semibold text-white hover:bg-[#004C7A]"
                >
                  Review Product <ArrowRight size={14} />
                </button>
              </div>
            </section>
          )}

          {/* TAB 3: REVIEW */}
          {tab === "Review" && (
            <section className="space-y-5">
              <div className="border-b border-[#E5EBF0] pb-3">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#4A1F2A]">
                  <Check size={17} className="text-green-600" />
                  Review Product Details
                </h3>
                <p className="mt-1 text-[11px] text-[#71808D]">
                  Confirm the information before creating the product.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {[
                  ["SKU", form.sku],
                  ["Product Name", form.name],
                  ["Category", selectedCategory?.name || "—"],
                  ["Brand", form.brand || "—"],
                  ["Barcode", form.barcode || "—"],
                  ["UOM", form.uom || "—"],
                  ["Base Price", currency(form.basePrice === "" ? price : basePrice)],
                  ["Selling Price", currency(price)],
                  ["GST Rate", `${tax}%`],
                  ["Status", form.status],
                  ["Serial Tracking", form.trackSerial ? "Enabled" : "Disabled"],
                ].map(([title, value]) => (
                  <div key={title} className="rounded-lg border border-[#E0E7ED] p-3">
                    <p className="text-[11px] text-[#81909C]">{title}</p>
                    <p className="mt-1 break-words text-sm font-semibold text-[#3F2931]">{value}</p>
                  </div>
                ))}
              </div>

              {imagePreview && (
                <div className="flex items-center gap-3 rounded-lg border border-[#E0E7ED] p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="Product" className="h-16 w-16 rounded-md border object-contain" />
                  <div>
                    <p className="text-xs font-semibold text-[#3F2931]">Product image selected</p>
                    <p className="text-[11px] text-[#71808D]">{selectedImage?.name || "Ready"}</p>
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-[#D9E5ED] bg-[#F2F7FA] p-3 text-[11px] text-[#536B7B]">
                <Info size={14} className="mr-2 inline text-[#005F99]" />
                Product will be created in your authenticated tenant catalogue.
              </div>

              <div className="flex flex-wrap justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTab("Pricing & Tracking")}
                  className="h-9 rounded-md border border-[#CBD5E1] px-4 text-xs font-semibold hover:border-[#C8102E] hover:bg-[#FFF5F6] hover:text-[#C8102E]"
                >
                  Previous
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#C8102E] px-5 text-xs font-bold text-white hover:bg-[#A90D27] disabled:opacity-60"
                >
                  <Save size={14} />
                  {uploading ? "Uploading Image..." : saving ? "Saving Product..." : "Save Product"}
                </button>
              </div>
            </section>
          )}
        </div>
      </form>

      <div className="flex items-center gap-2 text-[11px] text-[#81909C]">
        <ShieldCheck size={14} />
        Secure tenant-scoped product creation · Existing authentication is retained.
      </div>
    </main>
  );
}
