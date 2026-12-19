"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CourseCard, type PublicCourseSummary } from "@/components/ui/CourseCard";

export function FeaturedCoursesSection({
  courses,
  isLoading,
}: {
  courses: PublicCourseSummary[];
  isLoading: boolean;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
            Featured Programs
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Explore live &amp; recorded batches
          </h2>
        </div>
        <Link
          href="/courses"
          className="group inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-[#1D4ED8] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#EFF6FF]"
        >
          <span>View all courses</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-2xl border border-blue-100 bg-white"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </section>
  );
}
