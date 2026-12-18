
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Eye,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

const RED = "#C8102E";
const BLUE = "#005F99";
const PAGE_LIMIT = 10;

type TenantStatus = "active" | "inactive" | "suspended";
type StatusFilter = "all" | TenantStatus;

type TenantRecord = {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  created_at: string;
  updated_at: string;
};

type ApiResult<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
};

type TenantForm = {
  name: string;
  slug: string;
};

async function readApiResponse<T>(response: Response): Promise<ApiResult<T>> {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      `Unexpected server response (${response.status}). Please check the API connection.`
    );
  }

  const result = (await response.json()) as ApiResult<T>;

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Something went wrong.");
  }

  return result;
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

function StatusBadge({ status }: { status: TenantStatus }) {
  const styles: Record<TenantStatus, string> = {
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    inactive: "bg-slate-100 text-slate-600 border-slate-200",
    suspended: "bg-red-50 text-red-700 border-red-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${styles[status]}`}
    >
      <span
        className={`mr-2 h-1.5 w-1.5 rounded-full ${
          status === "active"
            ? "bg-emerald-500"
            : status === "suspended"
              ? "bg-red-500"
              : "bg-slate-400"
        }`}
      />
      {status}
    </span>
  );
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<TenantRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    suspended: 0,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">(
    "create"
  );
  const [selectedTenant, setSelectedTenant] = useState<TenantRecord | null>(
    null
  );
  const [form, setForm] = useState<TenantForm>({
    name: "",
    slug: "",
  });

  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);

  const fetchTenants = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
        search: search.trim(),
        status: statusFilter,
      });

      const response = await fetch(`/api/backend/tenants?${params}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await readApiResponse<TenantRecord[]>(response);

      setTenants(Array.isArray(result.data) ? result.data : []);
      setTotal(result.meta?.total ?? 0);
      setTotalPages(Math.max(1, result.meta?.totalPages ?? 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load tenants."
      );
      setTenants([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  const fetchStats = useCallback(async () => {
    try {
      const statuses: TenantStatus[] = [
        "active",
        "inactive",
        "suspended",
      ];

      const [allResponse, ...statusResponses] = await Promise.all([
        fetch("/api/backend/tenants?page=1&limit=1&status=all", {
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }),
        ...statuses.map((status) =>
          fetch(
            `/api/backend/tenants?page=1&limit=1&status=${status}`,
            {
              credentials: "include",
              cache: "no-store",
              headers: { Accept: "application/json" },
            }
          )
        ),
      ]);

      const allResult = await readApiResponse<TenantRecord[]>(allResponse);
      const statusResults = await Promise.all(
        statusResponses.map((response) =>
          readApiResponse<TenantRecord[]>(response)
        )
      );

      setStats({
        total: allResult.meta?.total ?? 0,
        active: statusResults[0].meta?.total ?? 0,
        inactive: statusResults[1].meta?.total ?? 0,
        suspended: statusResults[2].meta?.total ?? 0,
      });
    } catch {
      // Keep the directory usable if the separate KPI requests fail.
    }
  }, []);

  useEffect(() => {
    void fetchTenants();
  }, [fetchTenants]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  const refresh = () => {
    void fetchTenants();
    void fetchStats();
  };

  const openCreateModal = () => {
    setSelectedTenant(null);
    setForm({ name: "", slug: "" });
    setModalMode("create");
    setModalOpen(true);
    setError("");
  };

  const openTenantModal = (
    tenant: TenantRecord,
    mode: "edit" | "view"
  ) => {
    setSelectedTenant(tenant);
    setForm({
      name: tenant.name,
      slug: tenant.slug,
    });
    setModalMode(mode);
    setModalOpen(true);
    setError("");
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setSelectedTenant(null);
  };

  const handleNameChange = (value: string) => {
    setForm((current) => ({
      ...current,
      name: value,
      slug:
        modalMode === "create"
          ? value
              .toLowerCase()
              .trim()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "")
          : current.slug,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (modalMode === "view") return;

    const name = form.name.trim();
    const slug = form.slug.trim().toLowerCase();

    if (name.length < 2) {
      setError("Tenant name must contain at least 2 characters.");
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError(
        "Slug must contain lowercase letters, numbers, and hyphens only."
      );
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const isEdit = modalMode === "edit" && selectedTenant;
      const url = isEdit
        ? `/api/backend/tenants/${selectedTenant.id}`
        : "/api/backend/tenants";

      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        credentials: "include",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ name, slug }),
      });

      await readApiResponse<TenantRecord>(response);

      setSuccess(
        isEdit
          ? "Tenant updated successfully."
          : "Tenant created successfully."
      );

      setModalOpen(false);
      setSelectedTenant(null);

      if (!isEdit) setPage(1);

      await fetchTenants();
      await fetchStats();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save tenant."
      );
    } finally {
      setSaving(false);
    }
  };

  const updateTenantStatus = async (
    tenant: TenantRecord,
    nextStatus: TenantStatus
  ) => {
    const confirmed = window.confirm(
      `Are you sure you want to change "${tenant.name}" status to ${nextStatus}?`
    );

    if (!confirmed) return;

    setStatusUpdating(tenant.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/backend/tenants/${tenant.id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      await readApiResponse<TenantRecord>(response);

      setSuccess(`${tenant.name} status changed to ${nextStatus}.`);

      await fetchTenants();
      await fetchStats();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update tenant status."
      );
    } finally {
      setStatusUpdating(null);
    }
  };

  const rangeLabel = useMemo(() => {
    if (total === 0) return "Showing 0 tenants";

    const start = (page - 1) * PAGE_LIMIT + 1;
    const end = Math.min(page * PAGE_LIMIT, total);

    return `Showing ${start}-${end} of ${total} tenants`;
  }, [page, total]);

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/60 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>Administration</span>
            <ChevronRight size={13} />
            <span className="text-slate-800">Tenant Management</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tenant Master
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage organizations and their platform access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Live Database
          </span>

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
            style={{ backgroundColor: RED }}
          >
            <Plus size={17} />
            Add Tenant
          </button>
        </div>
      </div>

      {/* Alerts */}
      {success && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={17} />
            {success}
          </span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="flex items-center gap-2">
            <CircleAlert size={17} />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Total Tenants</p>
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-700">
              <Building2 size={19} />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {stats.total}
          </p>
          <p className="mt-1 text-xs text-slate-400">Registered organizations</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Active</p>
            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-700">
              <CheckCircle2 size={19} />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-700">
            {stats.active}
          </p>
          <p className="mt-1 text-xs text-slate-400">Currently active tenants</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Inactive</p>
            <div className="rounded-lg bg-slate-100 p-2.5 text-slate-600">
              <Building2 size={19} />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-700">
            {stats.inactive}
          </p>
          <p className="mt-1 text-xs text-slate-400">Inactive organizations</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Suspended</p>
            <div className="rounded-lg bg-red-50 p-2.5 text-red-700">
              <ShieldCheck size={19} />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-red-700">
            {stats.suspended}
          </p>
          <p className="mt-1 text-xs text-slate-400">Suspended organizations</p>
        </div>
      </div>

      {/* Directory */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Tenant Directory
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              View and manage registered tenants.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search tenants..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-64"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Tenant</th>
                <th className="px-5 py-4">Tenant Slug</th>
                <th className="px-5 py-4">Created On</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <Loader2
                      size={25}
                      className="mx-auto animate-spin text-slate-400"
                    />
                    <p className="mt-3 text-sm text-slate-500">
                      Loading tenants...
                    </p>
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <Building2
                      size={30}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No tenants found
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Try changing your search or status filter.
                    </p>
                  </td>
                </tr>
              ) : (
                tenants.map((tenant) => (
                  <tr
                    key={tenant.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
                          style={{
                            background: `linear-gradient(135deg, ${RED}, ${BLUE})`,
                          }}
                        >
                          {tenant.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {tenant.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            ID: {tenant.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-600">
                        {tenant.slug}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(tenant.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={tenant.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          title="View tenant"
                          onClick={() => openTenantModal(tenant, "view")}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          title="Edit tenant"
                          onClick={() => openTenantModal(tenant, "edit")}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-amber-50 hover:text-amber-700"
                        >
                          <Pencil size={16} />
                        </button>

                        {tenant.status === "active" ? (
                          <button
                            type="button"
                            title="Suspend tenant"
                            disabled={statusUpdating === tenant.id}
                            onClick={() =>
                              void updateTenantStatus(tenant, "suspended")
                            }
                            className="rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            {statusUpdating === tenant.id
                              ? "Updating..."
                              : "Suspend"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            title="Activate tenant"
                            disabled={statusUpdating === tenant.id}
                            onClick={() =>
                              void updateTenantStatus(tenant, "active")
                            }
                            className="rounded-lg px-2.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                          >
                            {statusUpdating === tenant.id
                              ? "Updating..."
                              : "Activate"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">{rangeLabel}</p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>

            <span className="px-2 text-xs font-medium text-slate-600">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-col justify-between gap-2 text-xs text-slate-400 sm:flex-row">
        <span>Fortuna Connect Hub · Tenant Administration</span>
        <span className="flex items-center gap-2">
          <ShieldCheck size={14} className="text-emerald-600" />
          SUPER_ADMIN access · PostgreSQL
        </span>
      </div>

      {/* Create / Edit / View Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div
              className="flex items-center justify-between px-6 py-5 text-white"
              style={{
                background: `linear-gradient(110deg, ${RED}, ${BLUE})`,
              }}
            >
              <div>
                <h3 className="text-lg font-bold">
                  {modalMode === "create"
                    ? "Add New Tenant"
                    : modalMode === "edit"
                      ? "Edit Tenant"
                      : "Tenant Details"}
                </h3>
                <p className="mt-1 text-xs text-white/80">
                  {modalMode === "view"
                    ? "Organization information"
                    : "Enter the organization details below"}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-white/90 transition hover:bg-white/15"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {modalMode === "view" && selectedTenant && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Tenant ID
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-slate-700">
                    {selectedTenant.id}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      Current status
                    </span>
                    <StatusBadge status={selectedTenant.status} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-4 border-t border-slate-200 pt-3">
                    <div>
                      <p className="text-xs text-slate-400">Created</p>
                      <p className="mt-1 text-sm font-medium text-slate-700">
                        {formatDate(selectedTenant.created_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Last Updated</p>
                      <p className="mt-1 text-sm font-medium text-slate-700">
                        {formatDate(selectedTenant.updated_at)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="tenant-name"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Tenant / Organization Name *
                </label>
                <input
                  id="tenant-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  readOnly={modalMode === "view"}
                  value={form.name}
                  onChange={(event) => handleNameChange(event.target.value)}
                  placeholder="Enter organization name"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 read-only:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="tenant-slug"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Tenant Slug *
                </label>
                <input
                  id="tenant-slug"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  readOnly={modalMode === "view"}
                  value={form.slug}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      slug: event.target.value.toLowerCase(),
                    }))
                  }
                  placeholder="organization-slug"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-3 font-mono text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 read-only:bg-slate-50"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Use lowercase letters, numbers, and hyphens only.
                </p>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <CircleAlert size={16} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  {modalMode === "view" ? "Close" : "Cancel"}
                </button>

                {modalMode !== "view" && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
                    style={{ backgroundColor: RED }}
                  >
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    {saving
                      ? "Saving..."
                      : modalMode === "edit"
                        ? "Save Changes"
                        : "Create Tenant"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
