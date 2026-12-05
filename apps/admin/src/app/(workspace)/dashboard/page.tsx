import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BadgePercent,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  FileCheck2,
  FileText,
  Globe2,
  Layers3,
  Megaphone,
  Package,
  RadioTower,
  Tags,
  Users,
} from "lucide-react";

const kpis = [
  {
    title: "Total Products",
    value: "—",
    description: "Products in the central catalogue",
    icon: Package,
    tone: "red",
    href: "/products",
  },
  {
    title: "Active Price Lists",
    value: "—",
    description: "Configured commercial price lists",
    icon: Tags,
    tone: "blue",
    href: "/pricing",
  },
  {
    title: "Active Promotions",
    value: "—",
    description: "Currently running campaigns",
    icon: Megaphone,
    tone: "violet",
    href: "/promotions",
  },
  {
    title: "Connected Channels",
    value: "—",
    description: "Websites and digital destinations",
    icon: RadioTower,
    tone: "teal",
    href: "/integration",
  },
  {
    title: "Published Content",
    value: "—",
    description: "Live pages, banners and content",
    icon: Globe2,
    tone: "teal",
    href: "/publishing",
  },
  {
    title: "Pending Approvals",
    value: "—",
    description: "Items awaiting business review",
    icon: FileCheck2,
    tone: "amber",
    href: "/audit",
  },
  {
    title: "Scheduled Publications",
    value: "—",
    description: "Content planned for future release",
    icon: CalendarClock,
    tone: "blue",
    href: "/publishing/schedule",
  },
  {
    title: "Publishing Issues",
    value: "—",
    description: "Failed or incomplete publishing jobs",
    icon: CircleAlert,
    tone: "orange",
    href: "/publishing",
  },
];

const operations = [
  {
    title: "Product Catalogue",
    description: "Maintain product information, categories and digital product records.",
    icon: Package,
    href: "/products",
    tone: "red",
  },
  {
    title: "Pricing Management",
    description: "Manage price lists and commercial pricing across customers and channels.",
    icon: Tags,
    href: "/pricing",
    tone: "blue",
  },
  {
    title: "Promotions & Offers",
    description: "Plan, configure and manage campaigns, offers and promotional periods.",
    icon: BadgePercent,
    href: "/promotions",
    tone: "violet",
  },
  {
    title: "Content Management",
    description: "Create and maintain product content, website pages and banners.",
    icon: FileText,
    href: "/content",
    tone: "amber",
  },
  {
    title: "Website Publishing",
    description: "Review, schedule and publish approved content to connected channels.",
    icon: Globe2,
    href: "/publishing",
    tone: "teal",
  },
  {
    title: "Business Analytics",
    description: "Explore business reports and performance insights from available data.",
    icon: BarChart3,
    href: "/analytics",
    tone: "indigo",
  },
];

const quickActions = [
  { label: "Add Product", description: "Create a catalogue item", icon: Package, href: "/products", tone: "red" },
  { label: "Create Price List", description: "Configure commercial pricing", icon: Tags, href: "/pricing", tone: "blue" },
  { label: "Create Promotion", description: "Set up a campaign or offer", icon: Megaphone, href: "/promotions", tone: "violet" },
  { label: "Manage Content", description: "Update pages and banners", icon: FileText, href: "/content", tone: "amber" },
];

const workflowItems = [
  {
    title: "Approval Queue",
    description: "Review pending product, pricing and content changes.",
    icon: CheckCircle2,
    href: "/audit",
    tone: "amber",
  },
  {
    title: "Publishing Schedule",
    description: "Check upcoming and scheduled website releases.",
    icon: CalendarClock,
    href: "/publishing/schedule",
    tone: "blue",
  },
  {
    title: "Channel Connectivity",
    description: "Review configured website and channel integrations.",
    icon: RadioTower,
    href: "/integration",
    tone: "teal",
  },
];

const publishingLinks = [
  { label: "Website Preview", description: "Preview content before release", icon: Globe2, href: "/publishing/preview" },
  { label: "Publishing Center", description: "Manage content publication", icon: Layers3, href: "/publishing" },
  { label: "Version History", description: "Review previous published versions", icon: Clock3, href: "/publishing/history" },
];

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-4">
      {eyebrow && (
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#C8102E]">
          {eyebrow}
        </p>
      )}
      <h2 className="text-lg font-bold tracking-tight text-slate-800">{title}</h2>
      {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
    </div>
  );
}

function EmptyState({
  title,
  description,
  href,
  action,
}: {
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
      <div className="rounded-2xl bg-white p-3 shadow-sm">
        <Activity size={22} className="text-slate-400" />
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">{description}</p>
      <Link
        href={href}
        className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#005F99] transition hover:text-[#C8102E]"
      >
        {action} <ArrowRight size={14} />
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="w-full min-w-0 space-y-7 pb-8">
      {/* Enterprise overview header */}
      <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-r from-[#A80D28] via-[#C8102E] to-[#005F99] px-5 py-6 text-white shadow-lg sm:px-7 sm:py-7">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[34px] border-white/10" />
        <div className="pointer-events-none absolute -bottom-28 right-[28%] h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[0.14em]">
            <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                </span>
                 FORTUNA CONNECT HUB
                </div>
                <h1 className="!text-white text-2xl font-bold tracking-tight sm:text-3xl">
                Enterprise Business Overview
                </h1>
            <p className="mt-2 max-w-xl !text-white/90 text-sm leading-6">
              A unified view of product information, commercial content,
              pricing, promotions and digital channel publishing across your
              supply chain business.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#C8102E] shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-red-50"
            >
              <Package size={17} /> Add Product
            </Link>
            <Link
              href="/publishing"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white/20"
            >
              <Globe2 size={17} /> Publishing Center
            </Link>
          </div>
        </div>
      </section>

      {/* KPI snapshot */}
      <section>
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <SectionHeading
            eyebrow="Business snapshot"
            title="Key Performance Indicators"
            description="A consolidated view of your Connect Hub workspace."
          />
          <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-medium text-slate-500 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            Live data connection pending
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {kpis.map((item) => {
            const Icon = item.icon;
            const toneClasses: Record<string, [string, string, string]> = {
              red: ["from-[#C8102E] to-[#ED5269]", "bg-red-50", "text-[#C8102E]"],
              blue: ["from-[#005F99] to-[#279BD5]", "bg-sky-50", "text-[#005F99]"],
              violet: ["from-[#8B5CF6] to-[#B18AFB]", "bg-violet-50", "text-violet-600"],
              teal: ["from-[#0F9D78] to-[#42C9A5]", "bg-emerald-50", "text-emerald-600"],
              amber: ["from-[#D97706] to-[#F5B544]", "bg-amber-50", "text-amber-600"],
              orange: ["from-[#EA580C] to-[#FB923C]", "bg-orange-50", "text-orange-600"],
              indigo: ["from-[#4F46E5] to-[#818CF8]", "bg-indigo-50", "text-indigo-600"],
            };
            const [gradient, soft, iconColor] = toneClasses[item.tone];

            return (
              <Link
                key={item.title}
                href={item.href}
                className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
              >
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${gradient} opacity-90 transition-all duration-300 group-hover:h-1.5`} />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">{item.title}</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-slate-800">{item.value}</p>
                  </div>
                  <div className={`rounded-xl ${soft} p-3 transition duration-300 group-hover:scale-110`}>
                    <Icon size={22} className={iconColor} />
                  </div>
                </div>
                <p className="mt-3 min-h-8 text-[11px] leading-4 text-slate-400">{item.description}</p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-[11px] font-semibold text-slate-500">View details</span>
                  <ArrowUpRight size={15} className="text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#C8102E]" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Commercial performance - future integration */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
            <SectionHeading
              eyebrow="Commercial intelligence"
              title="Orders & Sales Performance"
              description="Future view of orders and sales received from connected business channels."
            />
            <span className="w-fit rounded-full bg-sky-50 px-3 py-1 text-[10px] font-semibold text-[#005F99]">
              Planned integration
            </span>
          </div>
          <EmptyState
            title="Sales analytics will appear here"
            description="Once order channels are integrated, this area can show order trends, sales value, channel performance and product contribution using actual transaction data."
            href="/integration"
            action="Explore integrations"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <SectionHeading
            eyebrow="Product intelligence"
            title="Catalogue Insights"
            description="Product and category data health."
          />
          <div className="space-y-3">
            {[
              { label: "Product information completeness", icon: Package, href: "/products" },
              { label: "Category distribution", icon: Layers3, href: "/categories" },
              { label: "Customer and channel coverage", icon: Users, href: "/integration" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-[#005F99]/20 hover:bg-sky-50/60"
                >
                  <div className="rounded-lg bg-sky-50 p-2 text-[#005F99]">
                    <Icon size={18} />
                  </div>
                  <span className="flex-1 text-xs font-semibold text-slate-700 group-hover:text-[#005F99]">{item.label}</span>
                  <ChevronRight size={15} className="text-slate-400 transition group-hover:translate-x-1" />
                </Link>
              );
            })}
          </div>
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-[10px] leading-4 text-slate-500">
            Insight metrics will populate when catalogue and channel data are connected.
          </p>
        </div>
      </section>

      {/* Core modules */}
      <section>
        <SectionHeading
          eyebrow="Platform workspace"
          title="Business Operations"
          description="Quick access to the core Connect Hub capabilities."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {operations.map((item) => {
            const Icon = item.icon;
            const colorMap: Record<string, string> = {
              red: "bg-red-50 text-[#C8102E]",
              blue: "bg-sky-50 text-[#005F99]",
              violet: "bg-violet-50 text-violet-600",
              amber: "bg-amber-50 text-amber-600",
              teal: "bg-emerald-50 text-emerald-600",
              indigo: "bg-indigo-50 text-indigo-600",
            };
            return (
              <Link
                key={item.title}
                href={item.href}
                className="group flex min-w-0 items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#C8102E]/25 hover:bg-gradient-to-br hover:from-white hover:to-red-50/50 hover:shadow-lg"
              >
                <div className={`shrink-0 rounded-xl p-3 transition duration-300 group-hover:scale-110 ${colorMap[item.tone]}`}>
                  <Icon size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-800 transition group-hover:text-[#C8102E]">{item.title}</h3>
                    <ChevronRight size={16} className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#C8102E]" />
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500">{item.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Workflow and publishing health */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SectionHeading
            eyebrow="Business governance"
            title="Workflow Monitoring"
            description="Keep track of important business actions and operational reviews."
          />
          <div className="space-y-2">
            {workflowItems.map((item) => {
              const Icon = item.icon;
              const colorMap: Record<string, string> = {
                amber: "bg-amber-50 text-amber-600",
                blue: "bg-sky-50 text-[#005F99]",
                teal: "bg-emerald-50 text-emerald-600",
              };
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group flex items-center gap-3 rounded-xl p-3 transition hover:bg-slate-50"
                >
                  <div className={`rounded-lg p-2 ${colorMap[item.tone]}`}>
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-700 group-hover:text-[#005F99]">{item.title}</p>
                    <p className="mt-1 text-[11px] leading-4 text-slate-500">{item.description}</p>
                  </div>
                  <ArrowUpRight size={15} className="text-slate-400" />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SectionHeading
            eyebrow="Digital channels"
            title="Publishing & Channel Health"
            description="Manage the journey from content preparation to digital publication."
          />
          <div className="space-y-2">
            {publishingLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group flex items-center gap-3 rounded-xl p-3 transition hover:bg-sky-50"
                >
                  <div className="rounded-lg bg-sky-50 p-2 text-[#005F99] group-hover:bg-white">
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-700 group-hover:text-[#005F99]">{item.label}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{item.description}</p>
                  </div>
                  <ChevronRight size={15} className="text-slate-400" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick actions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionHeading
          eyebrow="Shortcuts"
          title="Quick Actions"
          description="Start common business tasks directly from your dashboard."
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            const colorMap: Record<string, string> = {
              red: "text-[#C8102E] bg-red-50",
              blue: "text-[#005F99] bg-sky-50",
              violet: "text-violet-600 bg-violet-50",
              amber: "text-amber-600 bg-amber-50",
            };
            return (
              <Link
                key={action.label}
                href={action.href}
                className="group flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4 transition-all duration-200 hover:border-[#C8102E]/20 hover:bg-gradient-to-r hover:from-red-50 hover:to-sky-50 hover:shadow-sm"
              >
                <div className={`rounded-lg p-2 ${colorMap[action.tone]}`}>
                  <Icon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-700">{action.label}</p>
                  <p className="mt-1 text-[10px] text-slate-500">{action.description}</p>
                </div>
                <ArrowUpRight size={15} className="shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#C8102E]" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent activity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-3">
              <Activity size={21} className="text-violet-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Recent Business Activity</h2>
              <p className="mt-1 text-xs text-slate-500">A unified audit trail of workspace changes.</p>
            </div>
          </div>
          <Link
            href="/audit"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#005F99] transition hover:text-[#C8102E]"
          >
            View Audit History <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="mt-5">
          <EmptyState
            title="Activity feed is ready for integration"
            description="Product updates, price changes, promotion approvals and publishing events will appear here when the audit feed is connected."
            href="/audit"
            action="Open audit history"
          />
        </div>
      </section>

      {/* Footer */}
      <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-4 text-[10px] text-slate-400 sm:flex-row">
        <p>© {new Date().getFullYear()} Fortuna Global Supply Chain Systems Pvt. Ltd.</p>
        <p className="font-semibold tracking-[0.14em]">POWERED BY FORTUNA</p>
      </div>
    </div>
  );
}
