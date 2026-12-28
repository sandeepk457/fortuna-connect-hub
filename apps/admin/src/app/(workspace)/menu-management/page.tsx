
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Globe, Search, RefreshCw, Plus, Pencil, Trash2, Eye,
  EyeOff, ChevronRight, ChevronDown, FolderTree, Menu,
  LayoutGrid, ExternalLink, ArrowUp, ArrowDown, Check,
  AlertCircle, Loader2, Layers3, Link2, X, Save,
  Package, ShoppingCart, Wallet, Send, Settings, BarChart3,
  Image as ImageIcon, Building2, FileText, GripVertical,
} from "lucide-react";

const API_BASE = "/api/backend";

type Scope = "ADMIN" | "WEBSITE";

type MenuItem = {
  menu_id: string;
  tenant_id: string;
  parent_menu_id: string | null;
  menu_label: string;
  menu_key: string;
  route_path: string | null;
  icon_name: string | null;
  menu_level: number;
  sort_order: number;
  phase: string | null;
  menu_scope: Scope;
  is_active: boolean;
  is_visible: boolean;
  children: MenuItem[];
};

type MenuForm = {
  menuLabel: string;
  menuKey: string;
  menuScope: Scope;
  parentMenuId: string;
  routePath: string;
  iconName: string;
  sortOrder: number;
  phase: string;
  isActive: boolean;
  isVisible: boolean;
};

const emptyForm: MenuForm = {
  menuLabel: "",
  menuKey: "",
  menuScope: "WEBSITE",
  parentMenuId: "",
  routePath: "",
  iconName: "Globe",
  sortOrder: 0,
  phase: "",
  isActive: true,
  isVisible: true,
};

const iconOptions = [
  "Globe", "Menu", "Package", "FolderTree", "ShoppingCart",
  "Wallet", "Send", "Settings", "BarChart3", "Image",
  "Building2", "FileText", "Layers3", "Link2",
];

const iconMap: Record<string, React.ElementType> = {
  Globe, Menu, Package, FolderTree, ShoppingCart, Wallet,
  Send, Settings, BarChart3, Image: ImageIcon, Building2,
  FileText, Layers3, Link2,
};

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? value as Record<string, unknown>
    : null;
}

function unwrapData(payload: unknown): unknown {
  let current = payload;

  for (let i = 0; i < 4; i++) {
    const obj = asObject(current);
    if (!obj || !("data" in obj)) break;
    current = obj.data;
  }

  return current;
}

function findArray(payload: unknown): unknown[] {
  const data = unwrapData(payload);

  if (Array.isArray(data)) return data;

  const obj = asObject(data);
  if (!obj) return [];

  for (const key of ["menus", "records", "items", "rows", "results"]) {
    if (Array.isArray(obj[key])) return obj[key] as unknown[];
  }

  return [];
}

function normalizeMenu(value: unknown): MenuItem | null {
  const obj = asObject(value);
  if (!obj) return null;

  const id = String(obj.menu_id ?? obj.menuId ?? "");
  if (!id) return null;

  const children = Array.isArray(obj.children)
    ? obj.children.map(normalizeMenu).filter((item): item is MenuItem => !!item)
    : [];

  return {
    menu_id: id,
    tenant_id: String(obj.tenant_id ?? ""),
    parent_menu_id: obj.parent_menu_id ? String(obj.parent_menu_id) : null,
    menu_label: String(obj.menu_label ?? obj.menuLabel ?? ""),
    menu_key: String(obj.menu_key ?? obj.menuKey ?? ""),
    route_path: obj.route_path ? String(obj.route_path) : null,
    icon_name: obj.icon_name ? String(obj.icon_name) : null,
    menu_level: Number(obj.menu_level ?? 1),
    sort_order: Number(obj.sort_order ?? 0),
    phase: obj.phase ? String(obj.phase) : null,
    menu_scope: (obj.menu_scope ?? obj.menuScope ?? "ADMIN") as Scope,
    is_active: obj.is_active !== false,
    is_visible: obj.is_visible !== false,
    children,
  };
}

function flattenMenus(items: MenuItem[]): MenuItem[] {
  return items.flatMap(item => [item, ...flattenMenus(item.children || [])]);
}

async function apiRequest(path: string, init?: RequestInit) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  const text = await response.text();
  let payload: unknown;

  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Backend returned a non-JSON response (${response.status}).`);
  }

  if (!response.ok) {
    const obj = asObject(payload);
    throw new Error(
      String(obj?.message ?? obj?.error ?? `Request failed (${response.status})`)
    );
  }

  return payload;
}

function StatCard({
  label, value, description, icon: Icon, gradient,
}: {
  label: string;
  value: number;
  description: string;
  icon: React.ElementType;
  gradient: string;
}) {
  return (
    <div className={`group relative isolate overflow-hidden rounded-2xl bg-gradient-to-br ${gradient} p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl`}>
      <div className="pointer-events-none absolute -right-7 -top-8 -z-10 h-32 w-32 rounded-full border border-white/10 bg-white/10 transition duration-500 group-hover:scale-125" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white/90">{label}</p>
          <h3 className="mt-3 text-4xl font-bold tracking-tight">{value}</h3>
          <p className="mt-2 text-xs text-white/75">{description}</p>
        </div>
        <div className="rounded-xl border border-white/15 bg-white/15 p-3">
          <Icon size={25} />
        </div>
      </div>
      <div className="mt-5 border-t border-white/15 pt-3 text-[10px] font-bold uppercase tracking-widest text-white/70">
        Fortuna Connect Hub
      </div>
    </div>
  );
}

export default function MenuManagementPage() {
  const [scope, setScope] = useState<Scope>("WEBSITE");
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [includeInactive, setIncludeInactive] = useState(true);
  const [notice, setNotice] = useState("");
  const [noticeKind, setNoticeKind] = useState<"success" | "error" | "info">("info");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MenuForm>(emptyForm);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);

  const loadMenus = useCallback(async () => {
    setLoading(true);

    try {
      const result = await apiRequest(
        `/menus?scope=${scope}&includeInactive=${includeInactive}`
      );

      const data = findArray(result);
      setMenus(
        data.map(normalizeMenu).filter((item): item is MenuItem => !!item)
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load menus.");
      setNoticeKind("error");
    } finally {
      setLoading(false);
    }
  }, [scope, includeInactive]);

  useEffect(() => {
    void loadMenus();
  }, [loadMenus]);

  const allMenus = useMemo(() => flattenMenus(menus), [menus]);

  const filteredMenus = useMemo(() => {
    if (!search.trim()) return menus;

    const query = search.toLowerCase();

    function filterTree(items: MenuItem[]): MenuItem[] {
      return items.reduce<MenuItem[]>((result, item) => {
        const children = filterTree(item.children || []);
        const matches =
          item.menu_label.toLowerCase().includes(query) ||
          item.menu_key.toLowerCase().includes(query) ||
          (item.route_path || "").toLowerCase().includes(query);

        if (matches || children.length) {
          result.push({ ...item, children });
        }

        return result;
      }, []);
    }

    return filterTree(menus);
  }, [menus, search]);

  const activeCount = allMenus.filter(item => item.is_active).length;
  const visibleCount = allMenus.filter(
    item => item.is_active && item.is_visible
  ).length;
  const parentCount = menus.length;
  const childCount = allMenus.length - parentCount;

  function notify(message: string, kind: "success" | "error" | "info" = "info") {
    setNotice(message);
    setNoticeKind(kind);
  }

  function openCreate(parent?: MenuItem) {
    setEditingId(null);
    setForm({
      ...emptyForm,
      menuScope: scope,
      parentMenuId: parent?.menu_id || "",
      sortOrder: parent ? parent.children.length + 1 : menus.length + 1,
    });
    setModalOpen(true);
  }

  function openEdit(item: MenuItem) {
    setEditingId(item.menu_id);
    setForm({
      menuLabel: item.menu_label,
      menuKey: item.menu_key,
      menuScope: item.menu_scope,
      parentMenuId: item.parent_menu_id || "",
      routePath: item.route_path || "",
      iconName: item.icon_name || "Globe",
      sortOrder: item.sort_order,
      phase: item.phase || "",
      isActive: item.is_active,
      isVisible: item.is_visible,
    });
    setModalOpen(true);
  }

  function updateField<K extends keyof MenuForm>(key: K, value: MenuForm[K]) {
    setForm(current => ({ ...current, [key]: value }));
  }

  async function saveMenu(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.menuLabel.trim() || !form.menuKey.trim()) {
      notify("Menu name and menu key are required.", "error");
      return;
    }

    if (form.parentMenuId === editingId) {
      notify("A menu cannot be its own parent.", "error");
      return;
    }

    setSaving(true);

    const payload = {
      menuLabel: form.menuLabel.trim(),
      menuKey: form.menuKey.trim().toLowerCase().replace(/\s+/g, "-"),
      menuScope: scope,
      parentMenuId: form.parentMenuId || null,
      routePath: form.routePath.trim() || null,
      iconName: form.iconName || null,
      sortOrder: Number(form.sortOrder),
      phase: form.phase || null,
      isActive: form.isActive,
      isVisible: form.isVisible,
    };

    try {
      if (editingId) {
        await apiRequest(`/menus/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        notify("Menu updated successfully.", "success");
      } else {
        await apiRequest("/menus", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Menu created successfully.", "success");
      }

      setModalOpen(false);
      await loadMenus();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to save menu.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function deactivateMenu(item: MenuItem) {
    if (!window.confirm(`Deactivate "${item.menu_label}"?`)) return;

    try {
      await apiRequest(`/menus/${item.menu_id}`, { method: "DELETE" });
      notify("Menu deactivated successfully.", "success");
      await loadMenus();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to deactivate menu.", "error");
    }
  }

  async function toggleVisibility(item: MenuItem) {
    try {
      await apiRequest(`/menus/${item.menu_id}`, {
        method: "PUT",
        body: JSON.stringify({ isVisible: !item.is_visible }),
      });

      notify(
        item.is_visible ? "Menu hidden successfully." : "Menu made visible.",
        "success"
      );
      await loadMenus();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to update visibility.", "error");
    }
  }

  async function moveMenu(item: MenuItem, direction: -1 | 1) {
    const siblings = item.parent_menu_id
      ? allMenus
          .filter(menu => menu.parent_menu_id === item.parent_menu_id)
          .sort((a, b) => a.sort_order - b.sort_order)
      : [...menus].sort((a, b) => a.sort_order - b.sort_order);

    const index = siblings.findIndex(menu => menu.menu_id === item.menu_id);
    const target = index + direction;

    if (target < 0 || target >= siblings.length) return;

    const reordered = [...siblings];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

    try {
      await apiRequest("/menus/reorder", {
        method: "PUT",
        body: JSON.stringify({
          scope,
          items: reordered.map((menu, position) => ({
            menuId: menu.menu_id,
            sortOrder: position + 1,
            parentMenuId: menu.parent_menu_id,
          })),
        }),
      });

      notify("Menu order updated.", "success");
      await loadMenus();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to reorder menus.", "error");
    }
  }

  function toggleExpand(id: string) {
    setExpanded(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  }

  function handlePreview() {
    setPreviewOpen(true);
  }

  function openWebsite() {
    const isLocal =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    const localUrl =
      process.env.NEXT_PUBLIC_STOREFRONT_LOCAL_URL || "http://localhost:3001";

    const productionUrl =
      process.env.NEXT_PUBLIC_STOREFRONT_URL ||
      "https://pepsico-storefront.vercel.app";

    window.open(
      isLocal ? localUrl : productionUrl,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function renderMenu(item: MenuItem, depth = 0): React.ReactNode {
    const Icon = iconMap[item.icon_name || ""] || Menu;
    const hasChildren = item.children.length > 0;
    const isExpanded = expanded.includes(item.menu_id);

    return (
      <div key={item.menu_id}>
        <div
          className={`group flex flex-col gap-3 border-b border-[#EDF0F3] px-4 py-4 transition hover:bg-[#FFF8F9] sm:flex-row sm:items-center ${
            !item.is_active ? "opacity-60" : ""
          }`}
          style={{ paddingLeft: `${16 + depth * 25}px` }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => toggleExpand(item.menu_id)}
              disabled={!hasChildren}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#8A9AA7] hover:bg-[#F1F4F7] disabled:opacity-30"
              aria-label="Expand submenu"
            >
              {hasChildren
                ? isExpanded
                  ? <ChevronDown size={16} />
                  : <ChevronRight size={16} />
                : <GripVertical size={15} />}
            </button>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3F9] text-[#005F99]">
              <Icon size={19} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#4A1F2A]">
                {item.menu_label}
              </p>
              <p className="mt-1 truncate text-xs text-[#80505A]">
                {item.route_path || "Menu group"} · {item.menu_key}
              </p>
            </div>

            <span className="ml-auto rounded-md bg-[#F1F4F7] px-2 py-1 text-[10px] font-bold text-[#68434C]">
              L{item.menu_level}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
              item.is_active
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-600"
            }`}>
              {item.is_active ? "Active" : "Inactive"}
            </span>

            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
              item.is_visible
                ? "bg-[#EAF3F9] text-[#005F99]"
                : "bg-amber-50 text-amber-700"
            }`}>
              {item.is_visible ? "Visible" : "Hidden"}
            </span>

            <button
              type="button"
              onClick={() => void moveMenu(item, -1)}
              title="Move up"
              className="rounded-lg border border-[#D7E0E8] p-2 text-[#005F99] hover:bg-[#F1F8FC]"
            >
              <ArrowUp size={14} />
            </button>

            <button
              type="button"
              onClick={() => void moveMenu(item, 1)}
              title="Move down"
              className="rounded-lg border border-[#D7E0E8] p-2 text-[#005F99] hover:bg-[#F1F8FC]"
            >
              <ArrowDown size={14} />
            </button>

            <button
              type="button"
              onClick={() => openEdit(item)}
              title="Edit menu"
              className="rounded-lg border border-[#D7E0E8] p-2 text-[#005F99] hover:bg-[#F1F8FC]"
            >
              <Pencil size={14} />
            </button>

            <button
              type="button"
              onClick={() => void toggleVisibility(item)}
              title={item.is_visible ? "Hide menu" : "Show menu"}
              className="rounded-lg border border-[#D7E0E8] p-2 text-[#005F99] hover:bg-[#F1F8FC]"
            >
              {item.is_visible ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>

            <button
              type="button"
              onClick={() => void deactivateMenu(item)}
              title="Deactivate menu"
              className="rounded-lg border border-red-100 p-2 text-[#C8102E] hover:bg-[#FFF1F3]"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="bg-[#FAFBFC]">
            {item.children.map(child => renderMenu(child, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  const parentOptions = allMenus.filter(
    item => !item.parent_menu_id &&
      item.menu_scope === scope &&
      item.menu_id !== editingId
  );

  return (
    <div className="menu-management-page min-h-screen space-y-6 bg-slate-50/50 p-4 pb-10 md:p-6">

      {/* Page header */}
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8102E]">
            <Globe size={15} />
            <span>Fortuna Connect Hub</span>
            <ChevronRight size={13} />
            <span>Administration</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#4A1F2A] md:text-3xl">
            Menu Management
          </h1>

          <p className="mt-1 text-sm text-[#80505A]">
            Manage application navigation and website menus from one workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openWebsite}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#005F99] shadow-sm transition hover:bg-[#F1F8FC]"
          >
            <ExternalLink size={15} /> Open Website
          </button>

          <button
            type="button"
            onClick={() => void loadMenus()}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#005F99] shadow-sm transition hover:bg-[#F1F8FC] disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => openCreate()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-[#C8102E] to-[#005F99] px-5 text-xs font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <Plus size={16} /> Add New Menu
          </button>
        </div>
      </header>

      {/* Connection information */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white p-4 shadow-sm">
        <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#C8102E] to-[#005F99]" />
        <div className="flex flex-col justify-between gap-3 pl-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF3F9] text-[#005F99]">
              <Layers3 size={22} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#4A1F2A]">
                Menu Management Backend
              </h2>
              <p className="mt-1 text-xs text-[#71808D]">
                Menu records are retrieved from your tenant-specific backend configuration.
              </p>
            </div>
          </div>

          <span className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${
            loading
              ? "border-amber-200 bg-amber-50 text-amber-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}>
            <span className={`h-2 w-2 animate-pulse rounded-full ${
              loading ? "bg-amber-500" : "bg-emerald-500"
            }`} />
            {loading ? "Loading Menus" : "API Response Received"}
          </span>
        </div>
      </section>

      {/* KPI cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Menus"
          value={allMenus.length}
          description="Configured navigation items"
          icon={Menu}
          gradient="from-[#C8102E] to-[#A52A45]"
        />
        <StatCard
          label="Parent Menus"
          value={parentCount}
          description="Main navigation groups"
          icon={FolderTree}
          gradient="from-[#005F99] to-[#0786A5]"
        />
        <StatCard
          label="Sub Menus"
          value={childCount}
          description="Nested navigation items"
          icon={Layers3}
          gradient="from-[#A52A45] to-[#C8102E]"
        />
        <StatCard
          label="Visible Menus"
          value={visibleCount}
          description={`${activeCount} active menu items`}
          icon={Eye}
          gradient="from-[#0786A5] to-[#005F99]"
        />
      </section>

      {/* Scope selector */}
      <section className="overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white shadow-sm">
        <div className="border-b border-[#E6EBEF] px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="h-5 w-1 rounded-full bg-[#C8102E]" />
            <h2 className="text-lg font-bold text-[#4A1F2A]">
              Navigation Workspace
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#71808D]">
            Select the menu configuration you want to manage.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setScope("ADMIN");
              setSearch("");
              setExpanded([]);
            }}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              scope === "ADMIN"
                ? "border-[#C8102E] bg-[#FFF1F3] shadow-sm"
                : "border-[#E1E7EC] hover:border-[#9FC5DB] hover:bg-[#F5FAFD]"
            }`}
          >
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              scope === "ADMIN" ? "bg-[#C8102E] text-white" : "bg-[#EAF3F9] text-[#005F99]"
            }`}>
              <LayoutGrid size={21} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-[#4A1F2A]">Admin Sidebar Menus</p>
              <p className="mt-1 text-xs text-[#80505A]">
                Fortuna Connect Hub application navigation.
              </p>
            </div>
            {scope === "ADMIN" && <Check size={19} className="text-[#C8102E]" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setScope("WEBSITE");
              setSearch("");
              setExpanded([]);
            }}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              scope === "WEBSITE"
                ? "border-[#C8102E] bg-[#FFF1F3] shadow-sm"
                : "border-[#E1E7EC] hover:border-[#9FC5DB] hover:bg-[#F5FAFD]"
            }`}
          >
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              scope === "WEBSITE" ? "bg-[#C8102E] text-white" : "bg-[#EAF3F9] text-[#005F99]"
            }`}>
              <Globe size={21} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-[#4A1F2A]">Website Navigation Menus</p>
              <p className="mt-1 text-xs text-[#80505A]">
                Jaipuria storefront header and dropdown navigation.
              </p>
            </div>
            {scope === "WEBSITE" && <Check size={19} className="text-[#C8102E]" />}
          </button>
        </div>
      </section>

      {/* Menu list */}
      <section className="overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E6EBEF] px-5 py-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <div className="h-5 w-1 rounded-full bg-[#005F99]" />
              <h2 className="text-lg font-bold text-[#4A1F2A]">
                {scope === "ADMIN" ? "Admin Menu Configuration" : "Website Menu Configuration"}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#71808D]">
              Manage parent menus, child menus and navigation visibility.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openCreate()}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-[#C8102E] to-[#005F99] px-4 text-xs font-bold text-white shadow-sm"
          >
            <Plus size={15} /> Add Menu
          </button>
        </div>

        <div className="flex flex-col justify-between gap-3 border-b border-[#E6EBEF] px-5 py-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8A9AA7]" />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search menu name, key or URL..."
              className="h-10 w-full rounded-lg border border-[#D7E0E8] bg-white pl-9 pr-3 text-sm text-[#4A1F2A] outline-none transition placeholder:text-[#9AA8B3] focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#68434C]">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={event => setIncludeInactive(event.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              Include inactive
            </label>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setExpanded([]);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-3 text-xs font-semibold text-[#005F99] hover:bg-[#F1F8FC]"
            >
              <RefreshCw size={14} /> Reset
            </button>

            <span className="rounded-md bg-[#F1F4F7] px-3 py-2 text-xs font-semibold text-[#68434C]">
              {allMenus.length} Menus
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-[1fr_auto] bg-[#C8102E] px-5 py-3.5 text-[10px] font-bold uppercase tracking-widest text-white">
              <span>Menu Details</span>
              <span className="pr-2">Actions & Status</span>
            </div>

            {loading ? (
              <div className="flex flex-col items-center px-5 py-14 text-center">
                <Loader2 size={30} className="animate-spin text-[#005F99]" />
                <p className="mt-3 text-sm font-bold text-[#4A1F2A]">
                  Loading menu configuration...
                </p>
                <p className="mt-1 text-xs text-[#80505A]">
                  Fetching menu records from the backend.
                </p>
              </div>
            ) : filteredMenus.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-14 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FCE8EC] to-[#EAF3F9] text-[#005F99]">
                  <FolderTree size={30} />
                </div>
                <h3 className="text-base font-bold text-[#4A1F2A]">
                  No menus found
                </h3>
                <p className="mt-2 max-w-md text-xs leading-6 text-[#80505A]">
                  {search
                    ? "Try a different search term."
                    : "No menu records exist for this scope yet. Add your first menu to get started."}
                </p>
                {!search && (
                  <button
                    type="button"
                    onClick={() => openCreate()}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#C8102E] to-[#005F99] px-4 py-2.5 text-xs font-bold text-white"
                  >
                    <Plus size={15} /> Create First Menu
                  </button>
                )}
              </div>
            ) : (
              filteredMenus.map(item => renderMenu(item))
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-[#E6EBEF] bg-[#FAFBFC] px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs font-medium text-[#80505A]">
            Showing {filteredMenus.length} parent menu(s) and {allMenus.length} total items.
          </p>
          <button
            type="button"
            onClick={handlePreview}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#005F99] hover:bg-[#F1F8FC]"
          >
            <Eye size={15} /> Preview Navigation
          </button>
        </div>
      </section>

      {/* Navigation preview */}
      {previewOpen && (
        <section className="overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#E6EBEF] px-5 py-4">
            <div>
              <h2 className="text-lg font-bold text-[#4A1F2A]">
                Navigation Preview
              </h2>
              <p className="mt-1 text-xs text-[#71808D]">
                Preview of active and visible menu configuration.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-lg p-2 text-[#80505A] hover:bg-[#F1F4F7]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-5">
            <div className="rounded-xl border border-[#D7E0E8] bg-[#FAFBFC] p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="mr-3 text-sm font-extrabold text-[#4A1F2A]">
                  {scope === "WEBSITE" ? "JAIPURIA" : "FORTUNA ADMIN"}
                </span>

                {allMenus
                  .filter(item =>
                    !item.parent_menu_id &&
                    item.is_active &&
                    item.is_visible
                  )
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map(item => (
                    <div key={item.menu_id} className="group relative">
                      <span className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-[#005F99] hover:bg-[#EAF3F9]">
                        {item.menu_label}
                        {item.children.length > 0 && <ChevronDown size={13} />}
                      </span>

                      {item.children.filter(child => child.is_active && child.is_visible).length > 0 && (
                        <div className="absolute left-0 top-full z-20 hidden min-w-48 rounded-xl border border-[#D7E0E8] bg-white p-2 shadow-xl group-hover:block">
                          {item.children
                            .filter(child => child.is_active && child.is_visible)
                            .sort((a, b) => a.sort_order - b.sort_order)
                            .map(child => (
                              <div
                                key={child.menu_id}
                                className="rounded-lg px-3 py-2 text-xs font-medium text-[#4A1F2A] hover:bg-[#F1F8FC]"
                              >
                                {child.menu_label}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>

            <p className="mt-3 text-[11px] text-[#80505A]">
              This is an admin-side configuration preview. It does not publish changes to the live storefront.
            </p>
          </div>
        </section>
      )}

      {/* Add / Edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Menu configuration"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6EBEF] px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#4A1F2A]">
                  {editingId ? "Edit Menu" : "Create New Menu"}
                </h2>
                <p className="mt-1 text-xs text-[#80505A]">
                  Configure menu details and navigation settings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-[#80505A] hover:bg-[#F1F4F7]"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveMenu}>
              <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#4A1F2A]">
                      Menu Name *
                    </label>
                    <input
                      required
                      value={form.menuLabel}
                      onChange={event => updateField("menuLabel", event.target.value)}
                      placeholder="Enter menu name"
                      className="h-10 w-full rounded-lg border border-[#D7E0E8] px-3 text-sm text-[#4A1F2A] outline-none focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#4A1F2A]">
                      Menu Key *
                    </label>
                    <input
                      required
                      value={form.menuKey}
                      onChange={event => updateField("menuKey", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                      placeholder="about-us"
                      className="h-10 w-full rounded-lg border border-[#D7E0E8] px-3 text-sm text-[#4A1F2A] outline-none focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#4A1F2A]">
                      Menu Scope
                    </label>
                    <select
                      value={form.menuScope}
                      disabled
                      className="h-10 w-full rounded-lg border border-[#D7E0E8] bg-[#F5F7F9] px-3 text-sm text-[#4A1F2A]"
                    >
                      <option value="ADMIN">Admin Sidebar</option>
                      <option value="WEBSITE">Website Navigation</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#4A1F2A]">
                      Parent Menu
                    </label>
                    <select
                      value={form.parentMenuId}
                      onChange={event => updateField("parentMenuId", event.target.value)}
                      className="h-10 w-full rounded-lg border border-[#D7E0E8] bg-white px-3 text-sm text-[#4A1F2A] outline-none focus:border-[#005F99]"
                    >
                      <option value="">Main Menu (No Parent)</option>
                      {parentOptions.map(item => (
                        <option key={item.menu_id} value={item.menu_id}>
                          {item.menu_label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold text-[#4A1F2A]">
                      Route / Website URL
                    </label>
                    <input
                      value={form.routePath}
                      onChange={event => updateField("routePath", event.target.value)}
                      placeholder="/about-us or https://example.com"
                      className="h-10 w-full rounded-lg border border-[#D7E0E8] px-3 text-sm text-[#4A1F2A] outline-none focus:border-[#005F99] focus:ring-2 focus:ring-[#005F99]/10"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#4A1F2A]">
                      Menu Icon
                    </label>
                    <select
                      value={form.iconName}
                      onChange={event => updateField("iconName", event.target.value)}
                      className="h-10 w-full rounded-lg border border-[#D7E0E8] bg-white px-3 text-sm text-[#4A1F2A]"
                    >
                      {iconOptions.map(icon => (
                        <option key={icon} value={icon}>{icon}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#4A1F2A]">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.sortOrder}
                      onChange={event => updateField("sortOrder", Number(event.target.value))}
                      className="h-10 w-full rounded-lg border border-[#D7E0E8] px-3 text-sm text-[#4A1F2A]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#4A1F2A]">
                      Phase
                    </label>
                    <select
                      value={form.phase}
                      onChange={event => updateField("phase", event.target.value)}
                      className="h-10 w-full rounded-lg border border-[#D7E0E8] bg-white px-3 text-sm text-[#4A1F2A]"
                    >
                      <option value="">No Phase</option>
                      <option value="MVP">MVP</option>
                      <option value="PHASE 2">PHASE 2</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E1E7EC] bg-[#FAFBFC] p-4 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#4A1F2A]">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={event => updateField("isActive", event.target.checked)}
                      className="h-4 w-4 accent-[#C8102E]"
                    />
                    Active Menu
                  </label>

                  <label className="flex items-center gap-2 text-xs font-semibold text-[#4A1F2A]">
                    <input
                      type="checkbox"
                      checked={form.isVisible}
                      onChange={event => updateField("isVisible", event.target.checked)}
                      className="h-4 w-4 accent-[#C8102E]"
                    />
                    Visible in Navigation
                  </label>
                </div>

                <div className="rounded-lg border border-[#D7E0E8] bg-[#F1F8FC] p-3 text-xs leading-5 text-[#005F99]">
                  <strong>Note:</strong> Saving a menu updates its database configuration. Website publishing and live storefront delivery are separate integration steps.
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-[#E6EBEF] bg-[#FAFBFC] px-5 py-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D7E0E8] bg-white px-4 text-xs font-semibold text-[#005F99] hover:bg-[#F1F8FC]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-[#C8102E] to-[#005F99] px-5 text-xs font-bold text-white shadow-sm hover:shadow-md disabled:opacity-50"
                >
                  {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  {saving ? "Saving..." : editingId ? "Update Menu" : "Save Menu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notification */}
      {notice && (
        <div className={`flex items-start gap-3 rounded-xl border p-4 ${
          noticeKind === "success"
            ? "border-emerald-200 bg-emerald-50"
            : noticeKind === "error"
              ? "border-red-200 bg-red-50"
              : "border-amber-200 bg-amber-50"
        }`}>
          {noticeKind === "success"
            ? <Check size={19} className="mt-0.5 shrink-0 text-emerald-600" />
            : <AlertCircle size={19} className="mt-0.5 shrink-0 text-amber-600" />}
          <div className="flex-1">
            <p className={`text-sm font-bold ${
              noticeKind === "success"
                ? "text-emerald-800"
                : noticeKind === "error"
                  ? "text-red-800"
                  : "text-amber-800"
            }`}>
              {noticeKind === "success" ? "Operation completed" : noticeKind === "error" ? "Menu Management API error" : "Menu information"}
            </p>
            <p className="mt-1 text-xs text-[#68434C]">{notice}</p>
          </div>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs font-bold text-slate-600 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 px-1 text-[11px] text-[#80505A]">
        <Globe size={14} className="text-[#005F99]" />
        Admin and website menu configurations are managed separately.
        Live website delivery requires the publishing integration.
      </div>
    </div>
  );
}
