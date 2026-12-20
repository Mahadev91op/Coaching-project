"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileText,
  Globe,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutDashboard,
  Library,
  Megaphone,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Radio,
  Search,
  Settings,
  Shield,
  Smartphone,
  Sun,
  UserPlus,
  Users,
  Video,
  X,
} from "lucide-react";
import { ADMIN_MODULES } from "@/lib/admin-modules";
import { useAdminTheme } from "@/components/Providers";

const MODULE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  students: Users,
  admissions: UserPlus,
  teachers: GraduationCap,
  courses: BookOpen,
  batches: Layers,
  videos: Video,
  "live-classes": Radio,
  "study-materials": FileText,
  tests: ClipboardList,
  attendance: CalendarCheck,
  payments: CreditCard,
  assignments: ClipboardList,
  notifications: Bell,
  support: HelpCircle,
  "website-cms": Globe,
  reports: BarChart3,
  marketing: Megaphone,
  library: Library,
  certificates: Award,
  "staff-roles": Shield,
  "app-management": Smartphone,
  settings: Settings,
  security: Shield,
  help: HelpCircle,
};

const GROUPS = [
  "Core Operations",
  "Academics & Content",
  "Finance & Growth",
  "System & Control",
] as const;

const QUICK_LINKS = [
  { label: "New Admission", href: "/admissions" },
  { label: "Add Student", href: "/students" },
  { label: "Create Course", href: "/courses" },
  { label: "Collect Payment", href: "/payments" },
  { label: "Schedule Live Class", href: "/live-classes" },
  { label: "Send Announcement", href: "/notifications" },
];

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useAdminTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [moduleFilter, setModuleFilter] = useState("");

  const searchHits = useMemo(() => {
    const q = moduleFilter.trim().toLowerCase();
    if (!q) return [];
    return ADMIN_MODULES.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.features.some((f) => f.toLowerCase().includes(q)),
    ).slice(0, 8);
  }, [moduleFilter]);

  const navContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col justify-between bg-[#0F172A] text-slate-200">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-4">
          <Link href="/" className="flex items-center gap-2 overflow-hidden">
            {isCollapsed ? (
              <Image
                src="/brand/logo-symbol.png"
                alt="DevSamp"
                width={32}
                height={32}
                className="h-8 w-8 shrink-0"
              />
            ) : (
              <Image
                src="/brand/logo-horizontal-dark.png"
                alt="DevSamp Admin"
                width={140}
                height={32}
                className="h-7 w-auto"
              />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto p-2.5">
          {GROUPS.map((grp) => (
            <div key={grp} className="space-y-1">
              {!isCollapsed ? (
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {grp}
                </p>
              ) : null}
              {ADMIN_MODULES.filter((m) => m.group === grp).map((m) => {
                const Icon = MODULE_ICONS[m.slug] ?? LayoutDashboard;
                const active = pathname === m.href;
                return (
                  <Link
                    key={m.slug}
                    href={m.href}
                    title={m.title}
                    onClick={() => setDrawerOpen(false)}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      isCollapsed ? "justify-center px-2" : ""
                    } ${
                      active
                        ? "bg-[#2563EB] text-white shadow-sm"
                        : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-white" : "text-slate-400 group-hover:text-white"
                      }`}
                    />
                    {!isCollapsed ? <span className="truncate">{m.title}</span> : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="shrink-0 border-t border-slate-800 p-2.5">
        <Link
          href="/modules/settings"
          title="Institute Settings"
          className={`flex items-center gap-2.5 rounded-xl bg-slate-800/70 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white ${
            isCollapsed ? "justify-center px-2" : "justify-between"
          }`}
        >
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 shrink-0 text-slate-400" />
            {!isCollapsed ? <span>System Settings</span> : null}
          </div>
          {!isCollapsed ? <span className="h-2 w-2 rounded-full bg-emerald-400" /> : null}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="admin-canvas flex min-h-screen bg-[#F3F4F6] text-gray-900 transition-colors duration-200">
      <aside
        className={`hidden shrink-0 border-r border-slate-800 bg-[#0F172A] transition-all duration-200 lg:block ${
          collapsed ? "w-[72px]" : "w-[248px]"
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent(collapsed)}</div>
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[248px] border-r border-slate-800 bg-[#0F172A] shadow-xl">
            {navContent(false)}
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setDrawerOpen(false)} />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="admin-header sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 transition-colors duration-200 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-gray-700 hover:bg-gray-100 lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar width"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-gray-600 hover:bg-gray-100 hover:text-gray-900 lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-gray-900 sm:text-lg">{title}</h1>
              {subtitle ? (
                <p className="hidden truncate text-xs text-gray-500 sm:block">{subtitle}</p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden w-64 md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                placeholder="Search modules & features..."
                className="w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] py-2 pl-8 pr-3 text-xs outline-none focus:border-[#2563EB] focus:bg-white"
              />
              {searchHits.length > 0 ? (
                <div className="absolute left-0 right-0 top-10 z-50 rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-xl">
                  {searchHits.map((m) => (
                    <Link
                      key={m.slug}
                      href={m.href}
                      onClick={() => setModuleFilter("")}
                      className="block rounded-lg px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-100 hover:text-[#2563EB]"
                    >
                      {m.title}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickOpen((v) => !v)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Add</span>
              </button>
              {quickOpen ? (
                <div className="absolute right-0 top-11 z-50 w-48 rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-xl">
                  {QUICK_LINKS.map((q) => (
                    <Link
                      key={q.href}
                      href={q.href}
                      onClick={() => setQuickOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 hover:text-[#2563EB]"
                    >
                      + {q.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark or light theme"
              title={theme === "dark" ? "Switch to Light Theme" : "Switch to Dark Theme"}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-gray-50 px-3 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-slate-700" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <Link
              href="/modules/settings"
              className="hidden rounded-lg border border-[#E5E7EB] bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 sm:inline-flex"
            >
              Owner
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
