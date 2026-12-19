"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Compass,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Radio,
  User,
  X,
} from "lucide-react";
import { webSession } from "@/lib/api";

const SIDEBAR_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/learning", label: "My Learning", icon: BookOpen },
  { href: "/dashboard/live", label: "Live Classes", icon: Radio },
  { href: "/dashboard/assignments", label: "Assignments", icon: ClipboardCheck },
  { href: "/dashboard/tests", label: "Tests & Exams", icon: ClipboardCheck },
  { href: "/dashboard/doubts", label: "Doubts", icon: MessageSquare },
  { href: "/dashboard/attendance", label: "Attendance", icon: Calendar },
  { href: "/dashboard/fees", label: "Fees & Receipts", icon: CreditCard },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/profile", label: "Profile & Settings", icon: User },
];

export function PortalShell({
  title,
  subtitle,
  studentName = "Student",
  rollNumber = "DevSamp Learner",
  children,
}: {
  title: string;
  subtitle?: string;
  studentName?: string;
  rollNumber?: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const userId = webSession.getUserId();
    if (!userId) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname || "/dashboard")}`);
      return;
    }
    setAuthChecked(true);
  }, [pathname, router]);

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-600 shadow-sm">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#155EEF] border-t-transparent" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  const handleSignOut = () => {
    webSession.clear();
    router.push("/login");
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <Link
          href="/courses"
          title="Browse all courses"
          className="flex items-center transition-transform duration-150 hover:scale-[1.02]"
        >
          <Image
            src="/brand/logo-horizontal.png"
            alt="DevSamp"
            width={142}
            height={32}
            className="h-7 w-auto"
          />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Student Portal" className="flex-1 space-y-1 overflow-y-auto p-3">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                active
                  ? "bg-[#EFF4FF] font-semibold text-[#155EEF]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-3">
          <Link
            href="/courses"
            onClick={() => setDrawerOpen(false)}
            className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-[#155EEF] hover:text-[#155EEF]"
          >
            <Compass className="h-[18px] w-[18px]" />
            <span>Explore Courses</span>
          </Link>
        </div>
      </nav>

      <div className="border-t border-slate-200 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{studentName}</p>
            <p className="truncate text-xs text-slate-500">{rollNumber ?? "Student"}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#EEF2F7]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-72 bg-white shadow-xl">{navContent}</div>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              {subtitle ? <p className="text-xs font-medium text-slate-500">{subtitle}</p> : null}
              <h1 className="text-lg font-bold tracking-tight text-slate-900">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/notifications"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8 animate-fade-up">
          {children}
        </main>
      </div>
    </div>
  );
}
