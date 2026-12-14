
"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  Users,
  UserCheck,
  UserX,
  LockKeyhole,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Shield,
  Mail,
  CalendarDays,
  Clock3,
  SlidersHorizontal,
  CircleAlert,
  UserRound,
  Plus,
  X,
  CheckCircle2,
  Eye,
  Pencil,
  Power,
  Trash2,
} from "lucide-react";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type UserRecord = {
  user_id: string;
  username: string;
  email: string;
  full_name: string | null;
  role_id: number;
  role_name: string;
  is_active: boolean;
  is_locked: boolean;
  failed_login_attempts: number;
  last_login: string | null;
  created_at: string;
  updated_at?: string;
};

type Role = {
  role_id: number;
  role_name: string;
  description: string | null;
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

type CreateUserInput = {
  fullName: string;
  username: string;
  email: string;
  roleId: number;
};

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const RED = "#C8102E";
const BLUE = "#005F99";

const INITIAL_FORM = {
  fullName: "",
  username: "",
  email: "",
  roleId: "",
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function formatDate(value: string | null) {
  if (!value) return "Never logged in";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function getRoleLabel(role: string) {
  return role.replaceAll("_", " ");
}

async function readApiResponse<T>(
  response: Response
): Promise<ApiResult<T>> {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    const body = await response.text();

    throw new Error(
      `API returned non-JSON response. HTTP ${response.status}. ${body.slice(0, 200)}`
    );
  }

  const result = (await response.json()) as ApiResult<T>;

  if (!response.ok || !result.success) {
    throw new Error(result.message || `Request failed: HTTP ${response.status}`);
  }

  return result;
}

// --------------------------------------------------
// STATUS BADGE
// --------------------------------------------------

function StatusBadge({ user }: { user: UserRecord }) {
  if (user.is_locked) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
        <LockKeyhole size={12} />
        Locked
      </span>
    );
  }

  if (user.is_active) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Active
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      Inactive
    </span>
  );
}

// --------------------------------------------------
// ROLE BADGE
// --------------------------------------------------

function RoleBadge({ role }: { role: string }) {
  const isSuperAdmin = role === "SUPER_ADMIN";
  const isAdmin = role === "ADMIN";

  const style = isSuperAdmin
    ? "border-red-200 bg-red-50 text-red-700"
    : isAdmin
      ? "border-blue-200 bg-blue-50 text-blue-700"
      : "border-slate-200 bg-slate-50 text-slate-600";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold tracking-wide ${style}`}
    >
      <ShieldCheck size={13} />
      {getRoleLabel(role)}
    </span>
  );
}

// --------------------------------------------------
// KPI CARD
// --------------------------------------------------

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
  iconBackground,
  accent,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  iconColor: string;
  iconBackground: string;
  accent: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div
        className="absolute left-0 top-0 h-full w-1"
        style={{ background: accent }}
      />

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>

          <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-800">
            {value.toLocaleString("en-IN")}
          </h3>

          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
          style={{ color: iconColor, background: iconBackground }}
        >
          <Icon size={21} strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// TABLE LOADING SKELETON
// --------------------------------------------------

function UserSkeleton() {
  return (
    <div className="animate-pulse space-y-4 p-5">
      {[1, 2, 3].map((item) => (
        <div key={item} className="flex items-center gap-4">
          <div className="h-11 w-11 rounded-full bg-slate-100" />

          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 rounded bg-slate-100" />
            <div className="h-3 w-56 rounded bg-slate-100" />
          </div>

          <div className="hidden h-7 w-24 rounded-full bg-slate-100 sm:block" />
        </div>
      ))}
    </div>
  );
}

// ==================================================
// USER MASTER PAGE
// ==================================================

export default function UsersPage() {
  // ----------------------------------------------
  // LIST STATE
  // ----------------------------------------------

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [roleId, setRoleId] = useState("all");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [error, setError] = useState("");
  const [rolesError, setRolesError] = useState("");

  // ----------------------------------------------
  // CREATE USER MODAL STATE
  // ----------------------------------------------

  const [showAddUser, setShowAddUser] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">("create");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [invitationLoadingId, setInvitationLoadingId] = useState<string | null>(null);
  const [invitationLink, setInvitationLink] = useState("");
  const [invitationMessage, setInvitationMessage] = useState("");

  const [form, setForm] = useState(INITIAL_FORM);

  // ----------------------------------------------
  // LOAD ROLES API
  // ----------------------------------------------

  const loadRoles = useCallback(async () => {
    setRolesLoading(true);
    setRolesError("");

    try {
      const response = await fetch("/api/backend/users/roles", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await readApiResponse<Role[]>(response);

      setRoles(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setRoles([]);

      setRolesError(
        err instanceof Error
          ? err.message
          : "Unable to load roles."
      );
    } finally {
      setRolesLoading(false);
    }
  }, []);

  // ----------------------------------------------
  // LOAD USERS API
  // ----------------------------------------------

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        status,
        page: String(page),
        limit: "10",
      });

      if (roleId !== "all") {
        params.set("roleId", roleId);
      }

      const response = await fetch(
        `/api/backend/users?${params.toString()}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const result = await readApiResponse<UserRecord[]>(response);

      setUsers(Array.isArray(result.data) ? result.data : []);
      setTotal(result.meta?.total ?? 0);
      setTotalPages(Math.max(result.meta?.totalPages ?? 1, 1));
    } catch (err) {
      setUsers([]);
      setTotal(0);
      setTotalPages(1);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  }, [search, status, roleId, page]);

  // ----------------------------------------------
  // INITIAL LOAD / FILTER CHANGE
  // ----------------------------------------------

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUsers();
    }, 300);

    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  // ----------------------------------------------
  // OPEN / CLOSE USER MODAL
  // ----------------------------------------------

  function openAddUserModal() {
    setModalMode("create");
    setSelectedUserId(null);
    setForm(INITIAL_FORM);
    setFormError("");
    setRolesError("");
    setShowAddUser(true);

    if (roles.length === 0) void loadRoles();
  }

  async function openUserModal(userId: string, mode: "view" | "edit") {
    setFormError("");
    setSuccessMessage("");
    setModalMode(mode);
    setSelectedUserId(userId);
    setForm(INITIAL_FORM);
    setShowAddUser(true);

    if (roles.length === 0) void loadRoles();

    try {
      const response = await fetch(`/api/backend/users/${encodeURIComponent(userId)}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const result = await readApiResponse<UserRecord>(response);
      const user = result.data;
      setForm({
        fullName: user.full_name || "",
        username: user.username || "",
        email: user.email || "",
        roleId: String(user.role_id),
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Unable to load user details.");
    }
  }

  function closeAddUserModal() {
    if (saving) return;
    setShowAddUser(false);
    setSelectedUserId(null);
    setForm(INITIAL_FORM);
    setFormError("");
  }

  // ----------------------------------------------
  // CREATE / UPDATE USER API
  // ----------------------------------------------

  async function handleSaveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (modalMode === "view") return;

    setFormError("");
    setSuccessMessage("");

    const fullName = form.fullName.trim();
    const username = form.username.trim();
    const email = form.email.trim().toLowerCase();
    const selectedRoleId = Number(form.roleId);

    if (!fullName || !username || !email || !form.roleId || !Number.isInteger(selectedRoleId) || selectedRoleId <= 0) {
      setFormError("Please complete all required fields.");
      return;
    }
    if (fullName.length < 2 || fullName.length > 150) {
      setFormError("Full name must be between 2 and 150 characters.");
      return;
    }
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username)) {
      setFormError("Username must be 3–50 characters. Use letters, numbers, dots, underscores or hyphens.");
      return;
    }
    if (email.length > 150) {
      setFormError("Email address must not exceed 150 characters.");
      return;
    }

    setSaving(true);
    try {
      const payload: CreateUserInput = { fullName, username, email, roleId: selectedRoleId };
      const isEdit = modalMode === "edit";
      if (isEdit && !selectedUserId) throw new Error("No user selected for update.");

      const response = await fetch(
        isEdit ? `/api/backend/users/${encodeURIComponent(selectedUserId!)}` : "/api/backend/users",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        }
      );
      const result = await readApiResponse<UserRecord>(response);
      setSuccessMessage(result.message || (isEdit ? "User updated successfully." : "User created successfully."));
      setShowAddUser(false);
      setSelectedUserId(null);
      setForm(INITIAL_FORM);
      await loadUsers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Unable to save user.");
    } finally {
      setSaving(false);
    }
  }

  // ----------------------------------------------
  // USER STATUS / DELETE ACTIONS
  // ----------------------------------------------

  async function handleToggleStatus(user: UserRecord) {
    const nextStatus = !user.is_active;
    const action = nextStatus ? "activate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${action} ${user.username}?`)) return;

    setActionLoadingId(user.user_id);
    setError("");
    setSuccessMessage("");
    try {
      const response = await fetch(`/api/backend/users/${encodeURIComponent(user.user_id)}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ isActive: nextStatus }),
      });
      const result = await readApiResponse<UserRecord>(response);
      setSuccessMessage(result.message || `User ${nextStatus ? "activated" : "deactivated"} successfully.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to ${action} user.`);
    } finally {
      setActionLoadingId(null);
    }
  }

  async function handleDeleteUser(user: UserRecord) {
    if (!window.confirm(`Deactivate ${user.username}? This action will not permanently delete the account.`)) return;

    setActionLoadingId(user.user_id);
    setError("");
    setSuccessMessage("");
    try {
      const response = await fetch(`/api/backend/users/${encodeURIComponent(user.user_id)}`, {
        method: "DELETE",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const result = await readApiResponse<UserRecord>(response);
      setSuccessMessage(result.message || "User deactivated successfully.");
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to deactivate user.");
    } finally {
      setActionLoadingId(null);
    }
  }



async function handleGenerateInvitation(user: UserRecord) {
  if (user.is_active || user.is_locked) return;

  if (!window.confirm(`Generate a registration invitation for ${user.email}?`)) {
    return;
  }

  setInvitationLoadingId(user.user_id);
  setInvitationLink("");
  setInvitationMessage("");
  setError("");

  try {
    const response = await fetch("/api/backend/auth/invitations", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        userId: user.user_id,
      }),
    });

    const result = await readApiResponse<{
      userId: string;
      username: string;
      email: string;
      fullName: string | null;
      invitationToken: string;
      expiresAt: string;
      expiresInHours: number;
    }>(response);

    const token = result.data.invitationToken;

    if (!token) {
      throw new Error("Invitation token was not returned by the server.");
    }

    const link = `${window.location.origin}/register?token=${encodeURIComponent(token)}`;

    setInvitationLink(link);
    setInvitationMessage(
      `Invitation generated for ${result.data.email}. Valid for ${result.data.expiresInHours} hours.`
    );

    await loadUsers();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to generate invitation."
    );
  } finally {
    setInvitationLoadingId(null);
  }
}

async function handleCopyInvitationLink() {
  if (!invitationLink) return;

  try {
    await navigator.clipboard.writeText(invitationLink);
    setSuccessMessage("Invitation link copied successfully.");
  } catch {
    setError("Unable to copy invitation link. Please copy it manually.");
  }
}




  // ----------------------------------------------
  // KPI CALCULATIONS
  // ----------------------------------------------

  const activeCount = users.filter(
    (user) => user.is_active && !user.is_locked
  ).length;

  const inactiveCount = users.filter(
    (user) => !user.is_active
  ).length;

  const lockedCount = users.filter(
    (user) => user.is_locked
  ).length;

  const firstRecord =
    total === 0 ? 0 : (page - 1) * 10 + 1;

  const lastRecord = Math.min(page * 10, total);

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="min-h-full space-y-6 pb-8">

      {/* PAGE HEADER */}

      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className="text-[11px] font-bold uppercase tracking-[0.15em]"
              style={{ color: RED }}
            >
              Administration
            </span>

            <span className="text-slate-300">/</span>

            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              User Management
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            User Master
          </h1>

          <p className="mt-1.5 text-sm text-slate-500">
            Manage workspace users, access status and role assignments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Live Database
          </span>

          <button
            type="button"
            onClick={openAddUserModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
            style={{ background: RED }}
          >
            <Plus size={17} />
            Add New User
          </button>

          <button
            type="button"
            onClick={() => {
              void loadUsers();
              void loadRoles();
            }}
            disabled={loading || rolesLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading || rolesLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </section>

      {/* SUCCESS MESSAGE */}

      {successMessage && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <CheckCircle2
            size={20}
            className="mt-0.5 shrink-0 text-emerald-600"
          />

          <div className="flex-1">
            <p className="text-sm font-semibold text-emerald-800">
              User created successfully
            </p>

            <p className="mt-1 text-sm text-emerald-700">
              {successMessage}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X size={17} />
          </button>
        </div>
      )}



      {/* INVITATION LINK */}

      {invitationLink && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <div className="flex items-start gap-3">
            <Mail size={20} className="mt-0.5 shrink-0 text-blue-700" />

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-blue-900">
                Registration Invitation Generated
              </h3>

              <p className="mt-1 text-sm text-blue-800">
                {invitationMessage}
              </p>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  readOnly
                  value={invitationLink}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-blue-200 bg-white px-3 text-xs text-slate-700 outline-none"
                />

                <button
                  type="button"
                  onClick={() => void handleCopyInvitationLink()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <CheckCircle2 size={15} />
                  Copy Invitation Link
                </button>
              </div>

              <p className="mt-2 text-xs text-blue-700">
                This invitation expires after 48 hours and can only be used once.
              </p>
            </div>
            

            <button
              type="button"
              onClick={() => {
                setInvitationLink("");
                setInvitationMessage("");
              }}
              className="text-blue-600 hover:text-blue-900"
            >
              <X size={17} />
            </button>
          </div>
        </div>
      )}





      {/* KPI CARDS */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Users"
          value={total}
          description="Registered workspace accounts"
          icon={Users}
          iconColor={BLUE}
          iconBackground="#EAF4FA"
          accent={BLUE}
        />

        <MetricCard
          title="Active Users"
          value={activeCount}
          description="Active on current page"
          icon={UserCheck}
          iconColor="#059669"
          iconBackground="#ECFDF5"
          accent="#10B981"
        />

        <MetricCard
          title="Inactive Users"
          value={inactiveCount}
          description="Inactive on current page"
          icon={UserX}
          iconColor="#D97706"
          iconBackground="#FFFBEB"
          accent="#F59E0B"
        />

        <MetricCard
          title="Locked Users"
          value={lockedCount}
          description="Locked on current page"
          icon={LockKeyhole}
          iconColor={RED}
          iconBackground="#FFF1F2"
          accent={RED}
        />
      </section>

      {/* USER DIRECTORY */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* DIRECTORY HEADER */}

        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl"
                style={{ background: "#FFF1F2", color: RED }}
              >
                <Users size={19} />
              </div>

              <h2 className="text-lg font-bold text-slate-800">
                User Directory
              </h2>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Search and manage registered workspace accounts.
            </p>
          </div>

          <span className="text-sm font-medium text-slate-500">
            {total.toLocaleString("en-IN")} total records
          </span>
        </div>

        {/* FILTER TOOLBAR */}

        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:px-6">
          <div className="relative min-w-0 flex-1">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search name, username or email..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <SlidersHorizontal
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-sm font-medium text-slate-600 outline-none focus:border-blue-400 sm:w-40"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="locked">Locked</option>
              </select>
            </div>

            <select
              value={roleId}
              onChange={(event) => {
                setRoleId(event.target.value);
                setPage(1);
              }}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 outline-none focus:border-blue-400 sm:w-48"
            >
              <option value="all">All roles</option>

              {roles.map((role) => (
                <option key={role.role_id} value={role.role_id}>
                  {getRoleLabel(role.role_name)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <CircleAlert
              size={19}
              className="mt-0.5 shrink-0 text-red-600"
            />

            <div>
              <p className="text-sm font-semibold text-red-800">
                Unable to load users
              </p>

              <p className="mt-1 text-sm text-red-700">{error}</p>

              <button
                type="button"
                onClick={() => void loadUsers()}
                className="mt-2 text-sm font-bold text-red-700 underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* USER TABLE */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-4">User Information</th>
                <th className="px-5 py-4">Username</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Last Login</th>
                <th className="px-5 py-4">Created Date</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7}>
                    <UserSkeleton />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
                      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <UserRound size={26} />
                      </div>

                      <h3 className="text-base font-bold text-slate-700">
                        No users found
                      </h3>

                      <p className="mt-1 max-w-sm text-sm text-slate-500">
                        Try changing your search term or selected filters.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr
                    key={user.user_id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    {/* USER INFORMATION */}

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-sm font-bold"
                          style={{
                            background: "#FFF1F2",
                            borderColor: "#FECDD3",
                            color: RED,
                          }}
                        >
                          {getInitials(user.full_name || user.username)}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-800">
                            {user.full_name || user.username}
                          </p>

                          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                            <Mail size={12} />
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* USERNAME */}

                    <td className="px-5 py-4">
                      <span className="text-sm font-semibold text-slate-700">
                        {user.username}
                      </span>
                    </td>

                    {/* ROLE */}

                    <td className="px-5 py-4">
                      <RoleBadge role={user.role_name} />
                    </td>

                    {/* STATUS */}

                    <td className="px-5 py-4">
                      <StatusBadge user={user} />
                    </td>

                    {/* LAST LOGIN */}

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Clock3 size={14} className="text-slate-400" />
                        {formatDate(user.last_login)}
                      </div>
                    </td>

                    {/* CREATED DATE */}

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <CalendarDays size={14} className="text-slate-400" />

                        {new Date(user.created_at).toLocaleDateString(
                          "en-IN",
                          {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          }
                        )}
                      </div>
                    </td>

                    {/* ACTIONS */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" title="View user" onClick={() => void openUserModal(user.user_id, "view")} className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">
                          <Eye size={15} />
                        </button>
                        <button type="button" title="Edit user" onClick={() => void openUserModal(user.user_id, "edit")} className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700">
                          <Pencil size={15} />
                        </button>



                          {!user.is_active && !user.is_locked && (
                            <button
                              type="button"
                              title="Generate registration invitation"
                              disabled={
                                invitationLoadingId === user.user_id ||
                                actionLoadingId === user.user_id
                              }
                              onClick={() => void handleGenerateInvitation(user)}
                              className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {invitationLoadingId === user.user_id ? (
                                <RefreshCw size={15} className="animate-spin" />
                              ) : (
                                <Mail size={15} />
                              )}
                            </button>
                            )}






                        <button type="button" title={user.is_active ? "Deactivate user" : "Activate user"} disabled={actionLoadingId === user.user_id} onClick={() => void handleToggleStatus(user)} className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40">
                          {actionLoadingId === user.user_id ? <RefreshCw size={15} className="animate-spin" /> : <Power size={15} />}
                        </button>
                        <button type="button" title="Deactivate user (soft delete)" disabled={actionLoadingId === user.user_id || !user.is_active} onClick={() => void handleDeleteUser(user)} className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40">
                          <Trash2 size={15} />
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

        <div className="flex flex-col justify-between gap-4 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-700">
              {firstRecord}–{lastRecord}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-700">{total}</span>{" "}
            users
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">
              {page} / {Math.max(totalPages, 1)}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Shield size={15} style={{ color: BLUE }} />

          <span>
            Protected by{" "}
            <b className="text-slate-700">Fortuna Connect Hub</b>{" "}
            access control
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          PostgreSQL Connected
        </div>
      </div>

      {/* ==================================================
          ADD NEW USER MODAL
      ================================================== */}

      {showAddUser && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              closeAddUserModal();
            }
          }}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{
                    background: "#FFF1F2",
                    color: RED,
                  }}
                >
                  <UserRound size={21} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    {modalMode === "create" ? "Create New User" : modalMode === "edit" ? "Edit User" : "View User"}
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {modalMode === "create" ? "Add a new user to Fortuna Connect Hub" : modalMode === "edit" ? "Update user details and role assignment" : "Review user details and account information"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={closeAddUserModal}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL FORM */}

            <form onSubmit={handleSaveUser}>
              <div className="max-h-[70vh] space-y-5 overflow-y-auto p-6">

                {/* PERSONAL INFORMATION */}

                <div>
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-slate-800">
                      Personal Information
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Enter the basic details of the new user.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                    {/* FULL NAME */}

                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Full Name <span className="text-red-600">*</span>
                      </label>

                      <input
                        type="text"
                        required
                        disabled={modalMode === "view"}
                        minLength={2}
                        maxLength={150}
                        autoFocus
                        value={form.fullName}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            fullName: event.target.value,
                          })
                        }
                        placeholder="Enter full name"
                        className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                      />
                    </div>

                    {/* USERNAME */}

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Username <span className="text-red-600">*</span>
                      </label>

                      <input
                        type="text"
                        required
                        disabled={modalMode === "view"}
                        minLength={3}
                        maxLength={50}
                        pattern="[a-zA-Z0-9._-]+"
                        value={form.username}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            username: event.target.value,
                          })
                        }
                        placeholder="e.g. john.smith"
                        className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                      />

                      <p className="mt-1 text-[11px] text-slate-400">
                        Letters, numbers, dot, underscore and hyphen.
                      </p>
                    </div>

                    {/* EMAIL */}

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Email Address <span className="text-red-600">*</span>
                      </label>

                      <input
                        type="email"
                        required
                        disabled={modalMode === "view"}
                        maxLength={150}
                        value={form.email}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            email: event.target.value,
                          })
                        }
                        placeholder="name@company.com"
                        className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                      />
                    </div>
                  </div>
                </div>

                {/* ROLE ASSIGNMENT */}

                <div className="border-t border-slate-100 pt-5">
                  <h3 className="text-sm font-bold text-slate-800">
                    Access & Role Assignment
                  </h3>

                  <p className="mb-4 mt-1 text-xs text-slate-400">
                    Select the access role for this user.
                  </p>

                  <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Assign Role <span className="text-red-600">*</span>
                  </label>

                  <select
                    required
                    disabled={modalMode === "view" || rolesLoading || roles.length === 0}
                    value={form.roleId}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        roleId: event.target.value,
                      })
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-slate-100"
                  >
                    <option value="">
                      {rolesLoading
                        ? "Loading roles..."
                        : roles.length === 0
                          ? "No roles available"
                          : "Select user role"}
                    </option>

                    {roles.map((role) => (
                      <option
                        key={role.role_id}
                        value={role.role_id}
                      >
                        {getRoleLabel(role.role_name)}
                      </option>
                    ))}
                  </select>

                  {rolesError && (
                    <div className="mt-2 flex items-start gap-2 text-xs text-red-600">
                      <CircleAlert size={15} className="shrink-0" />
                      <span>{rolesError}</span>

                      <button
                        type="button"
                        onClick={() => void loadRoles()}
                        className="font-bold underline"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {form.roleId && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-blue-50 p-3">
                      <ShieldCheck
                        size={16}
                        className="mt-0.5 shrink-0 text-blue-700"
                      />

                      <div>
                        <p className="text-xs font-bold text-blue-900">
                          {getRoleLabel(
                            roles.find(
                              (role) =>
                                String(role.role_id) === form.roleId
                            )?.role_name || ""
                          )}
                        </p>

                        <p className="mt-1 text-xs text-blue-700">
                          {roles.find(
                            (role) =>
                              String(role.role_id) === form.roleId
                          )?.description || "Role assigned to this user."}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* ACCOUNT ACTIVATION INFORMATION */}

                {modalMode === "create" && <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                  <div className="flex items-start gap-3">
                    <Mail
                      size={19}
                      className="mt-0.5 shrink-0 text-blue-700"
                    />

                    <div>
                      <p className="text-sm font-bold text-blue-900">
                        Account Activation
                      </p>

                      <p className="mt-1 text-xs leading-5 text-blue-800">
                        The account will be created as Inactive.
                        The user cannot sign in until the secure
                        password activation process is completed.
                      </p>
                    </div>
                  </div>
                </div>}

                {/* FORM ERROR */}

                {formError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5">
                    <CircleAlert
                      size={18}
                      className="mt-0.5 shrink-0 text-red-600"
                    />

                    <p className="text-sm font-medium text-red-700">
                      {formError}
                    </p>
                  </div>
                )}
              </div>

              {/* MODAL FOOTER */}

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeAddUserModal}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  {modalMode === "view" ? "Close" : "Cancel"}
                </button>

                {modalMode !== "view" && <button
                  type="submit"
                  disabled={saving || rolesLoading || roles.length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  style={{ background: RED }}
                >
                  {saving ? (
                    <>
                      <RefreshCw
                        size={16}
                        className="animate-spin"
                      />
                      {modalMode === "edit" ? "Updating User..." : "Creating User..."}
                    </>
                  ) : (
                    <>
                      {modalMode === "edit" ? <Pencil size={16} /> : <Plus size={17} />}
                      {modalMode === "edit" ? "Update User" : "Create User"}
                    </>
                  )}
                </button>}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
