
"use client";

import { useMemo, useState } from "react";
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
} from "lucide-react";

type CategoryStatus = "Active" | "Inactive";

type Category = {
  id: number;
  code: string;
  name: string;
  description: string;
  parentCategory: string;
  productCount: number;
  status: CategoryStatus;
  createdAt: string;
};

const initialCategories: Category[] = [
  {
    id: 1,
    code: "CAT-001",
    name: "Beverages",
    description: "Carbonated drinks and beverage products",
    parentCategory: "Main Category",
    productCount: 12,
    status: "Active",
    createdAt: "2026-11-01",
  },
  {
    id: 2,
    code: "CAT-002",
    name: "Packaged Drinking Water",
    description: "Packaged drinking water products",
    parentCategory: "Main Category",
    productCount: 8,
    status: "Active",
    createdAt: "2026-11-02",
  },
  {
    id: 3,
    code: "CAT-003",
    name: "Snacks",
    description: "Ready to eat snacks and food products",
    parentCategory: "Main Category",
    productCount: 15,
    status: "Active",
    createdAt: "2026-11-03",
  },
  {
    id: 4,
    code: "CAT-004",
    name: "Juices",
    description: "Fruit juice and non-carbonated beverages",
    parentCategory: "Beverages",
    productCount: 4,
    status: "Active",
    createdAt: "2026-11-04",
  },
  {
    id: 5,
    code: "CAT-005",
    name: "Energy Drinks",
    description: "Energy and sports drinks",
    parentCategory: "Beverages",
    productCount: 0,
    status: "Inactive",
    createdAt: "2026-11-05",
  },
];

const emptyForm = {
  code: "",
  name: "",
  description: "",
  parentCategory: "Main Category",
  status: "Active" as CategoryStatus,
};

export default function CategoriesPage() {
  const [categories, setCategories] =
    useState<Category[]>(initialCategories);

  const [activeTab, setActiveTab] = useState<
    "All" | "Active" | "Inactive"
  >("All");

  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);
  const [viewOnly, setViewOnly] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const totalCategories = categories.length;
  const activeCategories = categories.filter(
    (item) => item.status === "Active"
  ).length;
  const inactiveCategories = categories.filter(
    (item) => item.status === "Inactive"
  ).length;
  const totalProducts = categories.reduce(
    (sum, item) => sum + item.productCount,
    0
  );

  const filteredCategories = useMemo(() => {
    return categories.filter((item) => {
      const matchesTab =
        activeTab === "All" || item.status === activeTab;

      const searchValue = search.toLowerCase();

      const matchesSearch =
        item.name.toLowerCase().includes(searchValue) ||
        item.code.toLowerCase().includes(searchValue) ||
        item.description.toLowerCase().includes(searchValue);

      return matchesTab && matchesSearch;
    });
  }, [categories, activeTab, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCategories.length / pageSize)
  );

  const paginatedCategories = filteredCategories.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  function openCreateModal() {
    setEditingCategory(null);
    setForm({
      ...emptyForm,
      code: `CAT-${String(
        Math.max(0, ...categories.map((item) => item.id)) + 1
      ).padStart(3, "0")}`,
    });
    setViewOnly(false);
    setError("");
    setShowModal(true);
  }

  function openEditModal(category: Category, readOnly = false) {
    setEditingCategory(category);
    setForm({
      code: category.code,
      name: category.name,
      description: category.description,
      parentCategory: category.parentCategory,
      status: category.status,
    });
    setViewOnly(readOnly);
    setError("");
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingCategory(null);
    setError("");
  }

  function handleSave() {
    setError("");
    setSuccess("");

    const code = form.code.trim().toUpperCase();
    const name = form.name.trim();

    if (!code || !name) {
      setError("Category Code and Category Name are required.");
      return;
    }

    const duplicateCode = categories.some(
      (item) =>
        item.code.toLowerCase() === code.toLowerCase() &&
        item.id !== editingCategory?.id
    );

    if (duplicateCode) {
      setError("Category Code already exists.");
      return;
    }

    const duplicateName = categories.some(
      (item) =>
        item.name.toLowerCase() === name.toLowerCase() &&
        item.id !== editingCategory?.id
    );

    if (duplicateName) {
      setError("Category Name already exists.");
      return;
    }

    if (editingCategory) {
      setCategories((previous) =>
        previous.map((item) =>
          item.id === editingCategory.id
            ? {
                ...item,
                code,
                name,
                description: form.description.trim(),
                parentCategory: form.parentCategory,
                status: form.status,
              }
            : item
        )
      );
      setSuccess("Category updated successfully.");
    } else {
      const newCategory: Category = {
        id: Date.now(),
        code,
        name,
        description: form.description.trim(),
        parentCategory: form.parentCategory,
        productCount: 0,
        status: form.status,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      setCategories((previous) => [newCategory, ...previous]);
      setSuccess("Category created successfully.");
    }

    closeModal();
  }

  function toggleStatus(category: Category) {
    const nextStatus: CategoryStatus =
      category.status === "Active" ? "Inactive" : "Active";

    setCategories((previous) =>
      previous.map((item) =>
        item.id === category.id
          ? { ...item, status: nextStatus }
          : item
      )
    );
  }

  function resetFilters() {
    setSearch("");
    setActiveTab("All");
    setCurrentPage(1);
  }

  function exportCSV() {
    const header = [
      "Category Code",
      "Category Name",
      "Description",
      "Parent Category",
      "Products",
      "Status",
    ];

    const rows = filteredCategories.map((item) => [
      item.code,
      item.name,
      item.description,
      item.parentCategory,
      item.productCount,
      item.status,
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "fortuna-categories.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const inputClass =
    "h-10 w-full rounded-md border border-[#D7E0E8] bg-white px-3 text-sm text-[#4A1F2A] outline-none transition focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10 disabled:bg-[#F4F6F8]";

  const labelClass =
    "mb-1.5 block text-xs font-semibold text-[#5B2632]";

  return (
    <div className="space-y-5 pb-8">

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

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-[#C8102E] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A50D25]"
        >
          <Plus size={17} />
          Add Category
        </button>
      </div>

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
            {totalCategories}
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
            {activeCategories}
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
            {inactiveCategories}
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
            {totalProducts}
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
                onClick={exportCSV}
                className="rounded-md border border-[#D7E0E8] px-3 py-2 text-xs font-semibold text-[#005F99] hover:bg-[#F2F7FA]"
              >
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
                      ? totalCategories
                      : tab === "Active"
                        ? activeCategories
                        : inactiveCategories}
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
                onChange={(e) => {
                  setSearch(e.target.value);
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
                  <th className="px-4 py-3 text-[11px] font-bold">Category</th>
                  <th className="px-4 py-3 text-[11px] font-bold">Description</th>
                  <th className="px-4 py-3 text-[11px] font-bold">Parent Category</th>
                  <th className="px-4 py-3 text-center text-[11px] font-bold">Products</th>
                  <th className="px-4 py-3 text-center text-[11px] font-bold">Status</th>
                  <th className="px-4 py-3 text-center text-[11px] font-bold">Actions</th>
                </tr>
              </thead>

              <tbody>
                {paginatedCategories.map((category, index) => (
                  <tr
                    key={category.id}
                    className="border-b border-[#EDF0F3] transition hover:bg-[#FFF9FA]"
                  >
                    <td className="px-4 py-3 text-xs text-[#71808D]">
                      {(currentPage - 1) * pageSize + index + 1}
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
                            {category.code}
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
                      {category.parentCategory}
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
                          onClick={() => toggleStatus(category)}
                          className="text-[#80505A] hover:text-[#C8102E]"
                        >
                          <MoreHorizontal size={17} />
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
                        Try another search or create a new category.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EBF0] px-4 py-3">
            <p className="text-xs text-[#80505A]">
              Showing{" "}
              {filteredCategories.length === 0
                ? 0
                : (currentPage - 1) * pageSize + 1}
              {" "}to{" "}
              {Math.min(currentPage * pageSize, filteredCategories.length)}
              {" "}of {filteredCategories.length} categories
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((page) => page - 1)}
                className="rounded-md border border-[#D7E0E8] px-3 py-1.5 text-xs font-semibold text-[#5B2632] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-xs font-semibold text-[#5B2632]">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((page) => page + 1)}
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
                        totalCategories
                          ? (activeCategories / totalCategories) * 100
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
                        totalCategories
                          ? (inactiveCategories / totalCategories) * 100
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
                  {totalProducts}
                </p>
              </div>

              <div className="rounded-lg bg-[#FFF3F5] p-3">
                <p className="text-[10px] font-medium text-[#71808D]">
                  Unused Categories
                </p>
                <p className="mt-1 text-xl font-bold text-[#C8102E]">
                  {categories.filter((item) => item.productCount === 0).length}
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

              {error && (
                <div className="flex items-center gap-2 rounded-md border border-[#F2C5CD] bg-[#FFF1F3] p-3 text-xs font-medium text-[#B10F2A]">
                  <AlertCircle size={15} />
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <label className={labelClass}>
                    Category Code <span className="text-[#C8102E]">*</span>
                  </label>
                  <input
                    value={form.code}
                    onChange={(e) =>
                      setForm({ ...form, code: e.target.value })
                    }
                    disabled={viewOnly || !!editingCategory}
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
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    disabled={viewOnly}
                    placeholder="Enter category name"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Description
                  </label>
                  <textarea
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    disabled={viewOnly}
                    rows={3}
                    placeholder="Enter category description"
                    className="w-full resize-none rounded-md border border-[#D7E0E8] bg-white px-3 py-2.5 text-sm text-[#4A1F2A] outline-none focus:border-[#005F99] disabled:bg-[#F4F6F8]"
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Parent Category
                  </label>
                  <select
                    value={form.parentCategory}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        parentCategory: e.target.value,
                      })
                    }
                    disabled={viewOnly}
                    className={inputClass}
                  >
                    <option value="Main Category">Main Category</option>
                    {categories
                      .filter(
                        (item) =>
                          item.id !== editingCategory?.id &&
                          item.status === "Active"
                      )
                      .map((item) => (
                        <option key={item.id} value={item.name}>
                          {item.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as CategoryStatus,
                      })
                    }
                    disabled={viewOnly}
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
                </div>
              )}

              <p className="text-[10px] text-[#8A98A4]">
                * Mandatory fields. Category Code and Category Name must be unique.
              </p>
            </div>

            {/* MODAL FOOTER */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E6EBF0] bg-[#FAFBFC] px-5 py-4">
              <button
                type="button"
                onClick={closeModal}
                className="h-9 rounded-md border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#5B2632] hover:bg-[#F4F6F8]"
              >
                {viewOnly ? "Close" : "Cancel"}
              </button>

              {!viewOnly && (
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#C8102E] px-5 text-xs font-bold text-white hover:bg-[#A50D25]"
                >
                  <Save size={14} />
                  {editingCategory ? "Update Category" : "Save Category"}
                </button>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
