
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {  useRef } from "react";

import {
  Bell,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Command,
  LogOut,
  Menu,
  Search,
  Settings2,
  X,
  Package,
  ShoppingCart,
  Wallet,
  Layers,
  Send,
  BarChart3,
  Settings,
  Image as ImageIcon,
  Building2,
  Globe,
  FolderTree,
} from "lucide-react";

import {
  dashboardNavigation,
  navigationGroups,
  resolveNavigation,
} from "@/lib/navigation";

import type { CurrentUser } from "@/lib/auth";


type Props = {
  user: CurrentUser;
  children: React.ReactNode;
};

export default function AppShell({ user, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);


type DynamicMenu = {
  menu_id: string;
  menu_label: string;
  menu_key: string;
  route_path: string | null;
  icon_name: string | null;
  menu_level: number;
  sort_order: number;
  is_active: boolean;
  is_visible: boolean;
  children: DynamicMenu[];
};

type DynamicGroup = {
  label: string;
  icon: React.ElementType;
  items: {
    label: string;
    href: string;
    phase?: "MVP" | "PHASE 2";
  }[];
};

const menuIconMap: Record<string, React.ElementType> = {
  Package,
  ShoppingCart,
  Wallet,
  Layers,
  Send,
  BarChart3,
  Settings,
  Image: ImageIcon,
  Building2,
  Globe,
  FolderTree,
};

const [dynamicGroups, setDynamicGroups] =
  useState<DynamicGroup[]>(navigationGroups);

const [menusLoading, setMenusLoading] = useState(true);

useEffect(() => {
  let cancelled = false;

  async function loadAdminMenus() {
    try {
      const response = await fetch(
        "/api/backend/menus?scope=ADMIN&includeInactive=false",
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load Admin menus");
      }

      const result = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error("Invalid Admin menu response");
      }

      const groups: DynamicGroup[] = result.data
        .filter(
          (menu: DynamicMenu) =>
            menu.is_active && menu.is_visible
        )
        .sort(
          (a: DynamicMenu, b: DynamicMenu) =>
            a.sort_order - b.sort_order
        )
        .map((parent: DynamicMenu) => ({
          label: parent.menu_label,
          icon:
            menuIconMap[parent.icon_name || ""] || FolderTree,
          items: (parent.children || [])
            .filter(
              (child: DynamicMenu) =>
                child.is_active &&
                child.is_visible &&
                !!child.route_path
            )
            .sort(
              (a: DynamicMenu, b: DynamicMenu) =>
                a.sort_order - b.sort_order
            )
            .map((child: DynamicMenu) => ({
              label: child.menu_label,
              href: child.route_path!,
            })),
        }));

      if (!cancelled && groups.length > 0) {
        setDynamicGroups(groups);
      }
    } catch (error) {
      console.error("Admin navigation loading failed:", error);
      // Preserve existing navigation as fallback.
    } finally {
      if (!cancelled) {
        setMenusLoading(false);
      }
    }
  }

  loadAdminMenus();

  return () => {
    cancelled = true;
  };
}, []);



  const [expanded, setExpanded] = useState<string[]>(
    dynamicGroups
      .filter((group) =>
        group.items.some(
          (item) =>
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`),
        ),
      )
      .map((group) => group.label),
  );

  const [showSearch, setShowSearch] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
  const handleOutsideClick = (event: PointerEvent) => {
    if (
      profileDropdownRef.current &&
      !profileDropdownRef.current.contains(event.target as Node)
    ) {
      setShowProfileMenu(false);
    }
  };

  const handleEscape = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      setShowProfileMenu(false);
    }
  };

  document.addEventListener("pointerdown", handleOutsideClick);
  document.addEventListener("keydown", handleEscape);

  return () => {
    document.removeEventListener("pointerdown", handleOutsideClick);
    document.removeEventListener("keydown", handleEscape);
  };
}, []);


  const active = useMemo(
    () =>
      pathname === "/dashboard"
        ? dashboardNavigation
        : resolveNavigation(pathname),
    [pathname],
  );

  const DashboardIcon = dashboardNavigation.icon;

  
useEffect(() => {
  const activeGroup = dynamicGroups.find((group) =>
    group.items.some(
      (item) =>
        pathname === item.href ||
        pathname.startsWith(`${item.href}/`),
    ),
  );

  if (activeGroup) {
    setExpanded((old) =>
      old.includes(activeGroup.label)
        ? old
        : [...old, activeGroup.label],
    );
  }

  setMobileOpen(false);
  setShowSearch(false);
  setShowProfileMenu(false);
  setShowNotifications(false);
}, [pathname, dynamicGroups]);


  async function logout() {
  console.log("Logout button clicked");

  try {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });

    console.log("Logout API status:", response.status);
  } catch (error) {
    console.error("Logout API error:", error);
  }

  window.location.href = "/login-form.tsx";
}

  function toggleGroup(label: string) {
    setExpanded((old) =>
      old.includes(label)
        ? old.filter((item) => item !== label)
        : [...old, label],
    );
  }

  function closeSearch() {
    setShowSearch(false);
    setSearchText("");
  }

 
const searchResults = dynamicGroups
  .flatMap((group) =>
    group.items.map((item) => ({
      ...item,
      group: group.label,
    }))
  )
  .filter(
    (item) =>
      !searchText ||
      `${item.label} ${item.group} ${item.href}`
        .toLowerCase()
        .includes(searchText.toLowerCase())
  )
  .slice(0, 8);


  const showDashboardResult =
    !searchText ||
    "dashboard".includes(searchText.toLowerCase());

  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>

      {/* Mobile Navigation Overlay */}
      {mobileOpen && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`sidebar ${mobileOpen ? "mobile-visible" : ""}`}
      >
        {/* Fortuna Connect Hub Brand Header */}
        <div className="sidebar-brand">
          <Link
            href="/dashboard"
            style={{
              width: "250px",
              minWidth: "250px",
              flexShrink: 0,
            }}
            className="brand-lockup"
            title="Fortuna Connect Hub"
          >
            <Image
              src="/brand/connect-hub-logo.png"
              width={500}
              height={200}
              alt="Fortuna Connect Hub"
              className="hub-sidebar-logo"
              priority
              style={{
                width: "250px",
                height: "100px",
                maxWidth: "none",
                objectFit: "contain",
              }}
            />
          </Link>
        </div>

        {/* Menu Label */}
        <div className="sidebar-menu-label">MENU</div>

        {/* Main Navigation */}
        <nav className="main-nav" aria-label="Main navigation">

          {/* Dashboard */}
          <Link
            href={dashboardNavigation.href}
            onClick={() => setMobileOpen(false)}
            className={`nav-item ${
              pathname === "/dashboard" ? "active" : ""
            }`}
            title="Dashboard"
          >
            <DashboardIcon size={20} />
            <span>Dashboard</span>
          </Link>

         
{/* Navigation Groups */}
{dynamicGroups.map((group) => {
  const GroupIcon = group.icon;
  const open = expanded.includes(group.label);

  const isGroupActive = group.items.some(
    (item) =>
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`)
  );

  return (
    <div
      className={`nav-group ${
        isGroupActive ? "group-active" : ""
      } ${open ? "nav-group-open" : ""}`}
      key={group.label}
    >
      <button
        className={`nav-group-button ${
          isGroupActive ? "active-group" : ""
        }`}
        onClick={() => toggleGroup(group.label)}
        title={group.label}
        aria-expanded={open}
      >
        <GroupIcon size={20} />

        <span>{group.label}</span>

        <ChevronDown
          className={`nav-chevron ${open ? "open" : ""}`}
          size={17}
        />
      </button>

      {open && (
        <div className="sub-nav">
          {group.items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`sub-nav-item ${
                pathname === item.href ? "active" : ""
              }`}
            >
              <span className="sub-nav-dot" />

              <span>{item.label}</span>

              {item.phase && (
                <small title="Planned for a later release">
                  P2
                </small>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
})}



          {/* Sidebar Branding Card - Retained and scrolls with navigation */}
          {!collapsed && (
            <div className="sidebar-footer-card">
              <div className="sidebar-footer-content">
                <h3>Fortuna Connect Hub</h3>

                <p>
                  "A Product From Fortuna Global Supply Chain Systems"
                </p>

                <a
                  href="https://www.fortunaglobalsupplychain.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sidebar-footer-button"
                >
                  Visit Website
                </a>
              </div>
            </div>
          )}
        </nav>
      </aside>

      {/* Main Workspace */}
      <div className="workspace-column">

        {/* Top Header */}
        <header className="topbar">

          {/* Header Left */}
          <div className="topbar-left">

            {/* Desktop Sidebar Collapse / Expand */}
            <button
              className="sidebar-header-toggle"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={
                collapsed ? "Expand sidebar" : "Collapse sidebar"
              }
              title={
                collapsed ? "Expand sidebar" : "Collapse sidebar"
              }
            >
              <Menu size={20} />
            </button>

            {/* Mobile Navigation */}
            <button
              className="mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            {/* Breadcrumb */}
            <div className="breadcrumb">
              <span>Workspace</span>
              <ChevronRight size={14} />
              <strong>{active?.label ?? "Workspace"}</strong>
            </div>
          </div>

          {/* Header Actions */}
          <div className="topbar-actions">

            {/* Global Search */}
            <div className="header-search">
              <Search size={19} />

              <input
                type="text"
                value={searchText}
                onChange={(event) => {
                  setSearchText(event.target.value);
                  setShowSearch(true);
                  setShowNotifications(false);
                  setShowProfileMenu(false);
                }}
                onFocus={() => {
                  setShowSearch(true);
                  setShowNotifications(false);
                  setShowProfileMenu(false);
                }}
                placeholder="Search modules..."
                aria-label="Search Connect Hub modules"
                aria-expanded={showSearch}
              />

              {searchText && (
                <button
                  type="button"
                  className="header-search-clear"
                  onClick={() => setSearchText("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}

              <span className="search-shortcut">
                Search
              </span>
            </div>

            {/* Help */}
            <button
              className="topbar-icon"
              aria-label="Help"
              title="Help"
            >
              <CircleHelp size={19} />
            </button>

            {/* Notifications */}
            <div className="notification-wrapper">
              <button
                className={`topbar-icon notification ${
                  showNotifications ? "selected" : ""
                }`}
                aria-label="Notifications"
                title="Notifications"
                aria-expanded={showNotifications}
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfileMenu(false);
                  setShowSearch(false);
                }}
              >
                <Bell size={19} />
                <i />
              </button>

              {showNotifications && (
                <div className="notification-popover">
                  <div className="notification-header">
                    <div>
                      <strong>Notifications</strong>
                      <small>Fortuna Connect Hub</small>
                    </div>

                    <span className="notification-status">
                      Updates
                    </span>
                  </div>

                  <div className="notification-empty">
                    <div className="notification-empty-icon">
                      <Bell size={23} />
                    </div>

                    <strong>You're all caught up!</strong>

                    <p>
                      New notifications and important workspace
                      updates will appear here.
                    </p>
                  </div>

                  <div className="notification-footer">
                    Notifications for your workspace
                  </div>
                </div>
              )}
            </div>

            <div className="topbar-divider" />

            {/* User Profile */}
            {/* User Profile */}
<div ref={profileDropdownRef} className="profile-menu-wrapper">

  <button
    className="profile-button"
    onClick={() => {
      setShowProfileMenu((prev) => !prev);
      setShowNotifications(false);
      setShowSearch(false);
    }}
    aria-expanded={showProfileMenu}
  >
    <span className="avatar">
      {user.name
        .split(" ")
        .map((name) => name[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()}
    </span>

    <span className="profile-copy">
      <b>{user.name}</b>
      <small>{user.role.replaceAll("_", " ")}</small>
    </span>

    <ChevronDown size={15} />
  </button>

  {showProfileMenu && (
    <div className="profile-popover">
      <span className="profile-popover-label">
        SIGNED IN AS
      </span>

      <b>{user.name}</b>
      <small>{user.email}</small>

      <div className="profile-popover-rule" />

      <button
  type="button"
  className="profile-signout-button"
  onClick={logout}
>
  <LogOut size={16} />
  <span>Sign out</span>
</button>
    </div>
  )}

</div>

            {/* Logout */}
            {/* <button
              className="topbar-icon logout-button"
              title="Sign out"
              aria-label="Sign out"
              onClick={logout}
            >
              <LogOut size={19} />
            </button> */}
          </div>

          
        </header>

        {/* Search Results Panel */}
        {showSearch && (
          <div className="command-panel">
            <div className="command-title">
              <div className="command-title-label">
                <Command size={17} />
                <span>SEARCH MODULES</span>
              </div>

              <button
                className="command-clear"
                onClick={closeSearch}
                aria-label="Close search"
              >
                <X size={17} />
              </button>
            </div>

            {/* Navigation Search Results */}
            {searchResults.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeSearch}
                className="command-option"
              >
                <span>{item.label}</span>
                <span>{item.group}</span>
              </Link>
            ))}

            {/* Dashboard Search Result */}
            {showDashboardResult && (
              <Link
                href="/dashboard"
                onClick={closeSearch}
                className="command-option"
              >
                <span>Dashboard</span>
                <span>Overview</span>
              </Link>
            )}

            {/* No Results */}
            {searchResults.length === 0 && !showDashboardResult && (
              <div className="command-no-results">
                <Search size={20} />
                <strong>No matching modules found</strong>
                <span>Try another search term.</span>
              </div>
            )}

            <div className="command-hint">
              <Settings2 size={14} />
              Search Connect Hub modules
            </div>
          </div>
        )}

        {/* Page Content */}
        <main className="main-content">
          {children}
        </main>

        {/* Workspace Footer intentionally removed */}
      </div>
    </div>
  );
}
