"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  MessageSquareText,
  Radio,
  Smartphone,
} from "lucide-react";

const FEATURES = [
  {
    title: "HD Recorded & Live Classes",
    desc: "Stream chapter-wise lectures or join scheduled live sessions with instant replay access.",
    icon: Radio,
    href: "/courses",
  },
  {
    title: "Structured PDF Notes",
    desc: "Download curated revision sheets, formula handbooks, and annotated lecture slides.",
    icon: BookOpen,
    href: "/courses",
  },
  {
    title: "Weekly Mock Tests",
    desc: "Timed practice exams with instant scorecards, accuracy metrics, and rank insights.",
    icon: ClipboardCheck,
    href: "/courses",
  },
  {
    title: "1-on-1 Doubt Resolution",
    desc: "Post topic questions anytime and receive clear faculty explanations inside your batch.",
    icon: MessageSquareText,
    href: "/courses",
  },
  {
    title: "Attendance & Timetable",
    desc: "Track daily class attendance, upcoming schedules, and fee receipts in one dashboard.",
    icon: CalendarCheck,
    href: "/courses",
  },
  {
    title: "Web + Android & iOS Sync",
    desc: "Start a lesson on desktop and continue seamlessly on your phone with one account.",
    icon: Smartphone,
    href: "/courses",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="border-y border-blue-100 bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Why DevSamp</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Everything a serious student needs in one place
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Click any capability below to explore courses or jump straight into your student portal.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.title}
                href={feat.href}
                className="group rounded-2xl border border-blue-100 bg-[#F8FBFF] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#2563EB] hover:bg-white hover:shadow-lg hover:shadow-blue-900/5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] transition-colors group-hover:bg-[#2563EB] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                  Explore{" "}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
