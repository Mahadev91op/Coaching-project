"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-blue-100 bg-gradient-to-b from-[#EFF6FF] to-[#DBEAFE]/55 text-slate-700">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-4 md:col-span-2">
          <Link href="/" className="inline-flex items-center">
            <Image
              src="/brand/logo-horizontal.png"
              alt="DevSamp"
              width={150}
              height={34}
              className="h-8 w-auto"
            />
          </Link>
          <p className="max-w-md text-sm leading-relaxed text-slate-600">
            DevSamp Coaching Platform delivers structured live classes, curated study notes,
            assessments, and mentor support across Web and Mobile.
          </p>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            All learning systems operational
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Platform</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/courses" className="transition-colors hover:text-[#2563EB]">
                All Courses
              </Link>
            </li>
            <li>
              <a href="#features" className="transition-colors hover:text-[#2563EB]">
                Platform Features
              </a>
            </li>
            <li>
              <a href="#faculty" className="transition-colors hover:text-[#2563EB]">
                Faculty Mentors
              </a>
            </li>
            <li>
              <a href="#reviews" className="transition-colors hover:text-[#2563EB]">
                Student Reviews
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Student Portal
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/account" className="transition-colors hover:text-[#2563EB]">
                My Account
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="transition-colors hover:text-[#2563EB]">
                Learning Dashboard
              </Link>
            </li>
            <li>
              <Link href="/select-course" className="transition-colors hover:text-[#2563EB]">
                Course Switcher
              </Link>
            </li>
            <li>
              <a href="#faqs" className="transition-colors hover:text-[#2563EB]">
                FAQs &amp; Help
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-blue-200/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 DevSamp Coaching Platform. All rights reserved.</p>
          <p>Built for modern multi-device learning · Web, Android &amp; iOS</p>
        </div>
      </div>
    </footer>
  );
}
