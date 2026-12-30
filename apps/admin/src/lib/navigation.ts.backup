import {
  BarChart3,
  Building2,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Megaphone,
  Package,
  Send,
  Settings,
  Wallet,
  ShoppingCart,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

export type NavigationItem = {
  label: string;
  href: string;
  icon?: LucideIcon;
  phase?: "MVP" | "PHASE 2";
};

export type NavigationGroup = {
  label: string;
  icon: LucideIcon;
  items: NavigationItem[];
};

export const navigationGroups: NavigationGroup[] = [
  {
    label: "Catalog",
    icon: Package,
    items: [
      { label: "Product Catalog", href: "/products" },
      { label: "Categories", href: "/categories" },
    ],
  },
  {
    label: "POS & Sales",
    icon: ShoppingCart,
    items: [{ label: "POS Checkout", href: "/pos/checkout" }],
  },
  {
    label: "Commercial",
    icon: Wallet,
    items: [
      { label: "Pricing Management", href: "/pricing" },
      { label: "Promotions & Offers", href: "/promotions" },
    ],
  },
  {
  label: "Content",
  icon: Layers,
  items: [
    { label: "Media Library", href: "/media", icon: ImageIcon },
    { label: "Banner Studio", href: "/banners" },
    { label: "Content Pages", href: "/content" },
  ],
},
  {
    label: "Publishing",
    icon: Send,
    items: [
      { label: "Website Preview", href: "/publishing/preview" },
      { label: "Publishing Center", href: "/publishing" },
      { label: "Publish Schedule", href: "/publishing/schedule" },
      { label: "Version History", href: "/publishing/history" },
    ],
  },
  {
    label: "Insights",
    icon: BarChart3,
    items: [
      { label: "Analytics", href: "/analytics" },
      { label: "Reports", href: "/reports" },
      { label: "Audit History", href: "/audit" },
    ],
  },
  {
  label: "Administration",
  icon: Settings,
  items: [
    { label: "Users & Roles", href: "/users" },
    { label: "Tenant Master", href: "/tenants", icon: Building2 },
    { label: "Menu Management", href: "/menu-management" },
    { label: "Website Integration", href: "/integration" },
    { label: "Workspace Settings", href: "/settings" },
  ],
},
];

export const flatNavigation = navigationGroups.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    group: group.label,
  }))
);

function normalizePath(pathname: string) {
  if (!pathname) return "/";
  const path = pathname.split("?")[0].split("#")[0];
  if (path === "/") return "/";
  return path.replace(/\/+$/, "");
}

export function resolveNavigation(pathname: string) {
  const currentPath = normalizePath(pathname);

  return [...flatNavigation]
    .sort((a, b) => b.href.length - a.href.length)
    .find(
      (item) =>
        currentPath === item.href ||
        currentPath.startsWith(`${item.href}/`)
    );
}

export const dashboardNavigation = {
  label: "Dashboard",
  href: "/dashboard",
  icon: LayoutDashboard,
};

export const quickActions = [
  {
    label: "Add product",
    href: "/products/new",
    icon: Package,
  },
  {
    label: "Update pricing",
    href: "/pricing",
    icon: Wallet,
  },
  {
    label: "Create promotion",
    href: "/promotions",
    icon: Megaphone,
  },
  {
    label: "Publish website",
    href: "/publishing",
    icon: Send,
  },
];
