
import {
  Activity,
  BarChart3,
  Boxes,
  CalendarClock,
  ClipboardList,
  FileText,
  Globe,
  History,
  Layers,
  LayoutDashboard,
  Megaphone,
  Package,
  Send,
  Settings,
  ShieldCheck,
  Tags,
  Users,
  Wallet,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

// --------------------------------------------------
// Navigation Types
// --------------------------------------------------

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

// --------------------------------------------------
// Main Navigation Groups
// --------------------------------------------------

export const navigationGroups: NavigationGroup[] = [
  // Catalog
  {
    label: "Catalog",
    icon: Package,
    items: [
      {
        label: "Product Catalog",
        href: "/products",
      },
      {
        label: "Categories",
        href: "/categories",
      },
    ],
  },

  // Commercial
  {
    label: "Commercial",
    icon: Wallet,
    items: [
      {
        label: "Pricing Management",
        href: "/pricing",
      },
      {
        label: "Promotions & Offers",
        href: "/promotions",
      },
    ],
  },

  // Content
  {
    label: "Content",
    icon: Layers,
    items: [
      {
        label: "Banner Studio",
        href: "/banners",
      },
      {
        label: "Content Pages",
        href: "/content",
      },
    ],
  },

  // Publishing
  {
    label: "Publishing",
    icon: Send,
    items: [
      {
        label: "Website Preview",
        href: "/publishing/preview",
      },
      {
        label: "Publishing Center",
        href: "/publishing",
      },
      {
        label: "Publish Schedule",
        href: "/publishing/schedule",
      },
      {
        label: "Version History",
        href: "/publishing/history",
      },
    ],
  },

  // Insights
  {
    label: "Insights",
    icon: BarChart3,
    items: [
      {
        label: "Analytics",
        href: "/analytics",
      },
      {
        label: "Reports",
        href: "/reports",
      },
      {
        label: "Audit History",
        href: "/audit",
      },
    ],
  },

  // Administration
  {
    label: "Administration",
    icon: Settings,
    items: [
      {
        label: "Users & Roles",
        href: "/users",
      },
      {
        label: "Menu Management",
        href: "/menu-management",
      },
      {
        label: "Website Integration",
        href: "/integration",
      },
      {
        label: "Workspace Settings",
        href: "/settings",
      },
    ],
  },
];

// --------------------------------------------------
// Flat Navigation
// --------------------------------------------------

export const flatNavigation = navigationGroups.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    group: group.label,
  }))
);

// --------------------------------------------------
// Resolve Active Navigation
// --------------------------------------------------

export function resolveNavigation(pathname: string) {
  return (
    flatNavigation.find((item) => item.href === pathname) ||
    flatNavigation.find((item) =>
      pathname.startsWith(`${item.href}/`)
    )
  );
}

// --------------------------------------------------
// Dashboard Navigation
// --------------------------------------------------

export const dashboardNavigation = {
  label: "Dashboard",
  href: "/dashboard",
  icon: LayoutDashboard,
};

// --------------------------------------------------
// Dashboard Quick Actions
// --------------------------------------------------

export const quickActions = [
  {
    label: "Add product",
    href: "/products",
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
