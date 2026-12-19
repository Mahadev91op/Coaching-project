"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

const FACULTY = [
  {
    name: "Prof. Kavita Rao",
    role: "Algorithms & Competitive Programming",
    exp: "11+ yrs teaching · Ex-Senior SWE",
    specialty: "CS & DSA",
  },
  {
    name: "Dr. Rohan Kulkarni",
    role: "Database Internals & Distributed SQL",
    exp: "PhD Systems · PostgreSQL Specialist",
    specialty: "Backend",
  },
  {
    name: "Prof. Ananya Sen",
    role: "System Design & Cloud Architecture",
    exp: "10+ yrs building multi-tenant SaaS",
    specialty: "Architecture",
  },
];

export function FacultySection() {
  return (
    <section id="faculty" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
            Mentors &amp; Educators
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Learn from experienced faculty
          </h2>
        </div>
        <Link href="/courses" className="text-xs font-semibold text-[#2563EB] hover:underline">
          View faculty batches →
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {FACULTY.map((f) => (
          <Link
            key={f.name}
            href="/courses"
            className="group rounded-2xl border border-blue-100 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#2563EB] hover:shadow-lg"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] transition-colors group-hover:bg-[#2563EB] group-hover:text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8]">
                {f.specialty}
              </span>
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">{f.name}</h3>
            <p className="mt-1 text-sm font-semibold text-[#2563EB]">{f.role}</p>
            <p className="mt-2 text-xs text-slate-500">{f.exp}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
