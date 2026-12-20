"use client";

import { useMemo, useRef, useState } from "react";

import {
  ArrowDownToLine,
  CalendarDays,
  CheckCircle2,
  CirclePlus,
  Download,
  Edit3,
  History,
  IndianRupee,
  Layers3,
  Package,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";

// ============================================================
// 1. TYPES
// ============================================================

type PricingStatus =
  | "Published"
  | "Draft"
  | "Scheduled"
  | "Expired";

type Tab =
  | "All Pricing"
  | "Published"
  | "Draft"
  | "Scheduled"
  | "Expired";

type Slab = {
  minQty: string;
  maxQty: string;
  price: string;
};

type PricingRecord = {
  id: string;
  sku: string;
  product: string;
  category: string;
  mrp: number;
  sellingPrice: number;
  taxRate: number;
  effectiveFrom: string;
  effectiveTo: string;
  status: PricingStatus;
  slabs: Slab[];
};

type PricingForm = {
  productId: string;
  sku: string;
  product: string;
  category: string;
  mrp: string;
  sellingPrice: string;
  taxRate: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: PricingStatus;
  slabs: Slab[];
};

// ============================================================
// 2. SAMPLE PRICING DATA
// ============================================================

const initialRecords: PricingRecord[] = [
  {
    id: "PRC-0001",
    sku: "PEP-330",
    product: "Pepsi Cola 330 ml Can",
    category: "Cola",
    mrp: 40,
    sellingPrice: 35,
    taxRate: 40,
    effectiveFrom: "2026-12-01",
    effectiveTo: "2027-03-31",
    status: "Published",
    slabs: [
      { minQty: "1", maxQty: "11", price: "35.00" },
      { minQty: "12", maxQty: "47", price: "33.50" },
      { minQty: "48", maxQty: "", price: "32.00" },
    ],
  },
  {
    id: "PRC-0002",
    sku: "PEP-500",
    product: "Pepsi Cola 500 ml Bottle",
    category: "Cola",
    mrp: 50,
    sellingPrice: 40,
    taxRate: 40,
    effectiveFrom: "2026-12-15",
    effectiveTo: "2027-03-31",
    status: "Draft",
    slabs: [
      { minQty: "1", maxQty: "23", price: "40.00" },
      { minQty: "24", maxQty: "", price: "38.00" },
    ],
  },
  {
    id: "PRC-0003",
    sku: "MD-750",
    product: "Mountain Dew 750 ml Bottle",
    category: "Citrus",
    mrp: 60,
    sellingPrice: 45,
    taxRate: 40,
    effectiveFrom: "2026-12-20",
    effectiveTo: "2027-02-28",
    status: "Scheduled",
    slabs: [
      { minQty: "1", maxQty: "11", price: "45.00" },
      { minQty: "12", maxQty: "", price: "42.00" },
    ],
  },
  {
    id: "PRC-0004",
    sku: "7UP-250",
    product: "7UP 250 ml Can",
    category: "Lemon-lime",
    mrp: 30,
    sellingPrice: 25,
    taxRate: 40,
    effectiveFrom: "2026-10-01",
    effectiveTo: "2026-11-30",
    status: "Expired",
    slabs: [
      { minQty: "1", maxQty: "", price: "25.00" },
    ],
  },
];

// ============================================================
// 3. SAMPLE PRODUCT DATA
// ============================================================

const products = [
  {
    id: "p1",
    sku: "PEP-330",
    name: "Pepsi Cola 330 ml Can",
    category: "Cola",
    mrp: 40,
    tax: 40,
  },
  {
    id: "p2",
    sku: "PEP-500",
    name: "Pepsi Cola 500 ml Bottle",
    category: "Cola",
    mrp: 50,
    tax: 40,
  },
  {
    id: "p3",
    sku: "MD-750",
    name: "Mountain Dew 750 ml Bottle",
    category: "Citrus",
    mrp: 60,
    tax: 40,
  },
  {
    id: "p4",
    sku: "7UP-250",
    name: "7UP 250 ml Can",
    category: "Lemon-lime",
    mrp: 30,
    tax: 40,
  },
  {
    id: "p5",
    sku: "MIR-500",
    name: "Mirinda Orange 500 ml Bottle",
    category: "Orange",
    mrp: 50,
    tax: 40,
  },
];

// ============================================================
// 4. SHARED CONSTANTS & HELPERS
// ============================================================

const field =
  "h-9 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-xs text-[#263746] outline-none transition focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10 disabled:bg-[#F4F6F8]";

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value || 0);

const today = new Date().toISOString().slice(0, 10);

const emptyForm: PricingForm = {
  productId: "",
  sku: "",
  product: "",
  category: "",
  mrp: "",
  sellingPrice: "",
  taxRate: "40",
  effectiveFrom: today,
  effectiveTo: "",
  status: "Draft",
  slabs: [
    {
      minQty: "1",
      maxQty: "",
      price: "",
    },
  ],
};

// ============================================================
// 5. MAIN COMPONENT
// ============================================================

export default function PricingManagementPage() {

  // ----------------------------------------------------------
  // 5.1 Component State
  // ----------------------------------------------------------

  const [records, setRecords] =
    useState<PricingRecord[]>(initialRecords);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");

  const [tab, setTab] = useState<Tab>("All Pricing");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [form, setForm] =
    useState<PricingForm>(emptyForm);

  const [notice, setNotice] = useState("");
  const [importSummary, setImportSummary] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ----------------------------------------------------------
  // 5.2 Category Options
  // ----------------------------------------------------------

  const categories = useMemo(
    () => [
      "All Categories",
      ...Array.from(
        new Set(records.map((record) => record.category))
      ),
    ],
    [records]
  );

  // ----------------------------------------------------------
  // 5.3 Search, Category & Status Filtering
  // ----------------------------------------------------------

  const filtered = useMemo(() => {
    return records.filter((record) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        [
          record.sku,
          record.product,
          record.id,
          record.category,
        ].some((value) =>
          value.toLowerCase().includes(query)
        );

      const matchesCategory =
        category === "All Categories" ||
        record.category === category;

      const matchesTab =
        tab === "All Pricing" ||
        record.status === tab;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesTab
      );
    });
  }, [records, search, category, tab]);

  // ----------------------------------------------------------
  // 5.4 Pagination
  // ----------------------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  );

  const visible = filtered.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  // ----------------------------------------------------------
  // 5.5 KPI Calculations
  // ----------------------------------------------------------

  const published = records.filter(
    (record) => record.status === "Published"
  ).length;

  const drafts = records.filter(
    (record) => record.status === "Draft"
  ).length;

  const scheduled = records.filter(
    (record) => record.status === "Scheduled"
  ).length;

  // ==========================================================
  // 6. FORM HANDLERS
  // ==========================================================

  function openCreate() {
    setEditingId(null);

    setForm({
      ...emptyForm,
      effectiveFrom: today,
    });

    setModalOpen(true);
    setNotice("");
  }

  function openEdit(record: PricingRecord) {
    setEditingId(record.id);

    setForm({
      productId: "",
      sku: record.sku,
      product: record.product,
      category: record.category,
      mrp: String(record.mrp),
      sellingPrice: String(record.sellingPrice),
      taxRate: String(record.taxRate),
      effectiveFrom: record.effectiveFrom,
      effectiveTo: record.effectiveTo,
      status: record.status,
      slabs: record.slabs.map((slab) => ({
        ...slab,
      })),
    });

    setModalOpen(true);
    setNotice("");
  }

  function selectProduct(productId: string) {
    const selectedProduct = products.find(
      (product) => product.id === productId
    );

    if (!selectedProduct) {
      setForm((current) => ({
        ...current,
        productId: "",
        sku: "",
        product: "",
        category: "",
        mrp: "",
        taxRate: "40",
      }));

      return;
    }

    setForm((current) => ({
      ...current,
      productId,
      sku: selectedProduct.sku,
      product: selectedProduct.name,
      category: selectedProduct.category,
      mrp: String(selectedProduct.mrp),
      taxRate: String(selectedProduct.tax),
      sellingPrice:
        current.sellingPrice ||
        String(selectedProduct.mrp),
      slabs: current.slabs.map((slab, index) =>
        index === 0
          ? {
              ...slab,
              price:
                current.sellingPrice ||
                String(selectedProduct.mrp),
            }
          : slab
      ),
    }));
  }

  // ==========================================================
  // 7. QUANTITY SLAB HANDLERS
  // ==========================================================

  function updateSlab(
    index: number,
    key: keyof Slab,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      slabs: current.slabs.map((slab, slabIndex) =>
        slabIndex === index
          ? {
              ...slab,
              [key]: value,
            }
          : slab
      ),
    }));
  }

  function addSlab() {
    setForm((current) => ({
      ...current,
      slabs: [
        ...current.slabs,
        {
          minQty: "",
          maxQty: "",
          price: "",
        },
      ],
    }));
  }

  function removeSlab(index: number) {
    setForm((current) => ({
      ...current,
      slabs:
        current.slabs.length > 1
          ? current.slabs.filter(
              (_, slabIndex) => slabIndex !== index
            )
          : current.slabs,
    }));
  }

  // ==========================================================
  // 8. SAVE PRICING
  // ==========================================================

  function savePricing(
    status: PricingStatus = form.status
  ) {
    if (
      !form.sku ||
      !form.product ||
      !form.mrp ||
      !form.sellingPrice ||
      !form.effectiveFrom
    ) {
      setNotice(
        "Please complete product, MRP, selling price and effective from date."
      );

      return;
    }

    if (
      Number(form.sellingPrice) < 0 ||
      Number(form.mrp) < 0 ||
      Number(form.sellingPrice) > Number(form.mrp)
    ) {
      setNotice(
        "Enter valid prices. Selling price cannot exceed MRP."
      );

      return;
    }

    if (
      form.slabs.some(
        (slab) =>
          !slab.minQty ||
          !slab.price ||
          Number(slab.minQty) < 1 ||
          Number(slab.price) < 0
      )
    ) {
      setNotice(
        "Please enter valid minimum quantity and price for every slab."
      );

      return;
    }

    const record: PricingRecord = {
      id:
        editingId ||
        `PRC-${String(Date.now()).slice(-6)}`,
      sku: form.sku,
      product: form.product,
      category: form.category,
      mrp: Number(form.mrp),
      sellingPrice: Number(form.sellingPrice),
      taxRate: Number(form.taxRate || 0),
      effectiveFrom: form.effectiveFrom,
      effectiveTo: form.effectiveTo,
      status,
      slabs: form.slabs.map((slab) => ({
        ...slab,
      })),
    };

    setRecords((current) =>
      editingId
        ? current.map((item) =>
            item.id === editingId ? record : item
          )
        : [record, ...current]
    );

    setModalOpen(false);
    setNotice("");
  }

  // ==========================================================
  // 9. STATUS & DELETE HANDLERS
  // ==========================================================

  function changeStatus(
    record: PricingRecord,
    status: PricingStatus
  ) {
    setRecords((current) =>
      current.map((item) =>
        item.id === record.id
          ? {
              ...item,
              status,
            }
          : item
      )
    );
  }

  function deleteRecord(record: PricingRecord) {
    if (
      !window.confirm(
        `Delete pricing ${record.id} for ${record.sku}?`
      )
    ) {
      return;
    }

    setRecords((current) =>
      current.filter(
        (item) => item.id !== record.id
      )
    );
  }

  // ==========================================================
  // 10. CSV EXPORT & IMPORT TEMPLATE
  // ==========================================================

  function exportCsv() {
    const headers = [
      "Pricing ID",
      "SKU",
      "Product",
      "Category",
      "MRP",
      "Selling Price",
      "Tax Rate",
      "Effective From",
      "Effective To",
      "Status",
      "Quantity Slabs",
    ];

    const rows = filtered.map((record) => [
      record.id,
      record.sku,
      record.product,
      record.category,
      record.mrp,
      record.sellingPrice,
      record.taxRate,
      record.effectiveFrom,
      record.effectiveTo,
      record.status,
      record.slabs
        .map(
          (slab) =>
            `${slab.minQty}-${slab.maxQty || "+"}: ${slab.price}`
        )
        .join(" | "),
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\r\n");

    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;",
      })
    );

    const link = document.createElement("a");

    link.href = url;
    link.download = "fortuna-pricing-catalogue.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  function downloadTemplate() {
    const csv =
      "SKU,Product Name,MRP,Selling Price,Tax Rate,Effective From,Effective To,Min Qty,Max Qty,Slab Price,Status\r\n" +
      "PEP-330,Pepsi Cola 330 ml Can,40,35,40,2026-12-20,2027-03-31,1,11,35,Draft";

    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;",
      })
    );

    const link = document.createElement("a");

    link.href = url;
    link.download = "fortuna-pricing-import-template.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  function importCsv(file?: File) {
    if (!file) return;

    setImportSummary(
      `Selected ${file.name}. CSV validation and database import will be enabled with the backend integration.`
    );
  }

  // ==========================================================
  // 11. RESET FILTERS
  // ==========================================================

  function resetFilters() {
    setSearch("");
    setCategory("All Categories");
    setTab("All Pricing");
    setPage(1);
  }

  // ==========================================================
  // 12. KPI CARD DATA
  // ==========================================================

  const kpis = [
    {
      title: "Total Price Lists",
      value: records.length,
      description: "Pricing records created",
      icon: Layers3,
      bg: "bg-[#C8102E]",
    },
    {
      title: "Published Pricing",
      value: published,
      description: "Live on connected channel",
      icon: CheckCircle2,
      bg: "bg-[#005F99]",
    },
    {
      title: "Draft Changes",
      value: drafts,
      description: "Awaiting review or publish",
      icon: Edit3,
      bg: "bg-[#A92D45]",
    },
    {
      title: "Scheduled Pricing",
      value: scheduled,
      description: "Effective on a future date",
      icon: CalendarDays,
      bg: "bg-[#087BAA]",
    },
  ];

  const tabs: {
    label: Tab;
    count: number;
  }[] = [
    {
      label: "All Pricing",
      count: records.length,
    },
    {
      label: "Published",
      count: published,
    },
    {
      label: "Draft",
      count: drafts,
    },
    {
      label: "Scheduled",
      count: scheduled,
    },
    {
      label: "Expired",
      count: records.filter(
        (record) => record.status === "Expired"
      ).length,
    },
  ];

  // ==========================================================
  // 13. MAIN JSX
  // ==========================================================

  return (
    <main className="space-y-4 text-[#263746]">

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
            onClick={() => {
              setSearch("");
              setCategory("All Categories");
              setTab("All Pricing");
            }}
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
            accept=".csv,text/csv"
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

      {importSummary && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-[#B8D9EA] bg-[#F1F8FC] px-4 py-3 text-xs text-[#005F99]">

          <span>{importSummary}</span>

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

                {visible.length === 0 ? (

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

                        {products.map((product) => (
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
                onClick={() => savePricing("Draft")}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-[#005F99] bg-white px-4 text-xs font-semibold text-[#005F99] hover:bg-[#F1F8FC]"
              >
                <Save size={14} />
                Save Draft
              </button>

              <button
                type="button"
                onClick={() =>
                  savePricing(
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