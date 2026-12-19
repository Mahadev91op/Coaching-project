"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, LayoutDashboard, Menu, User, X } from "lucide-react";
import { webApi, webSession } from "@/lib/api";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/#features", label: "Features" },
  { href: "/#reviews", label: "Reviews" },
  { href: "/#faqs", label: "FAQs" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openingDash, setOpeningDash] = useState(false);

  const handleDashboardClick = async () => {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setOpeningDash(true);
    try {
      const enrolled = await webApi<Array<{ courseId: string }>>("/api/v1/student/enrollments");
      if (enrolled.length === 0) {
        router.push("/dashboard");
      } else if (enrolled.length === 1 && enrolled[0]) {
        webSession.setCourseId(enrolled[0].courseId);
        router.push("/dashboard");
      } else {
        router.push("/select-course");
      }
    } catch {
      router.push("/select-course");
    } finally {
      setOpeningDash(false);
      setMenuOpen(false);
    }
  };

  useEffect(() => {
    setIsLoggedIn(Boolean(webSession.getUserId()));
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        scrolled
          ? "border-blue-100 bg-white/95 shadow-[0_6px_24px_-10px_rgba(37,99,235,0.16)] backdrop-blur-md"
          : "border-blue-100/80 bg-white/90 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex h-17 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center rounded-lg py-1 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
        >
          <Image
            src="/brand/logo-horizontal.png"
            alt="DevSamp"
            width={158}
            height={36}
            priority
            className="h-8 w-auto"
          />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-blue-100 bg-[#F0F7FF] p-1 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : !link.href.startsWith("/#") && pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  active
                    ? "bg-[#2563EB] text-white shadow-xs"
                    : "text-slate-600 hover:bg-white hover:text-[#1D4ED8]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {isLoggedIn ? (
            <Link
              href="/account"
              title="Account Profile"
              className="group inline-flex items-center justify-center rounded-full border border-blue-200 bg-[#EFF6FF] p-2 text-[#1D4ED8] transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-100 active:scale-[0.96]"
            >
              <User className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
            </Link>
          ) : null}
          {isLoggedIn ? (
            <button
              type="button"
              disabled={openingDash}
              onClick={() => void handleDashboardClick()}
              className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:text-[#1D4ED8] active:scale-[0.97]"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>{openingDash ? "Opening..." : "Dashboard"}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:text-[#1D4ED8] active:scale-[0.97]"
            >
              <User className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>Student Login</span>
            </Link>
          )}

          <Link
            href="/courses"
            className="group inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-4.5 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
          >
            <span>Explore Courses</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-100 bg-white text-slate-700 transition-colors hover:bg-[#EFF6FF] active:scale-95 md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen ? (
        <div className="border-t border-blue-100 bg-white px-4 py-4 shadow-lg md:hidden animate-fade-up">
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => void handleDashboardClick()}
                  className="rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-2.5 text-center text-xs font-semibold text-[#1D4ED8]"
                >
                  Dashboard
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-2.5 text-center text-xs font-semibold text-[#1D4ED8]"
                >
                  Student Login
                </Link>
              )}
              <Link
                href="/courses"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-4 py-2.5 text-center text-xs font-semibold text-white"
              >
                Explore Courses
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
