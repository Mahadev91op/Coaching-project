"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, PlayCircle, Star, Users } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { webApi } from "@/lib/api";

interface CourseItem {
  id: string;
  title: string;
  instructorName: string;
  category: string;
  description: string;
  priceInr: number;
  originalPriceInr: number;
  thumbnailUrl: string | null;
  rating: string;
  studentsCount: number;
  totalLessons: number;
  isEnrolled: boolean;
}

export default function CoursesListingPage() {
  const [selectedCategory, setSelectedCategory] = useState("All Courses");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["web-explore-courses"],
    queryFn: () => webApi<CourseItem[]>("/api/v1/explore/courses"),
  });

  const courses = data ?? [];
  const categories = ["All Courses", ...Array.from(new Set(courses.map((c) => c.category)))];
  const filtered = courses.filter((c) =>
    selectedCategory === "All Courses" ? true : c.category === selectedCategory,
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
      <PublicHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#155EEF]">
              Course Catalog
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Explore all courses
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Browse structured batches, inspect full syllabi, and enroll securely.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-150 ${
                  selectedCategory === cat
                    ? "bg-[#0B162C] text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : isError ? (
          <div className="mt-8 rounded-2xl border border-red-200 bg-white p-8 text-center">
            <p className="font-semibold text-slate-900">Unable to load courses from server</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 rounded-lg bg-[#155EEF] px-4 py-2 text-sm font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((course) => {
              const discountPct =
                course.originalPriceInr > course.priceInr
                  ? Math.round(
                      ((course.originalPriceInr - course.priceInr) / course.originalPriceInr) * 100,
                    )
                  : 0;

              return (
                <Link
                  key={course.id}
                  href={`/courses/${course.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#155EEF] hover:shadow-md"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-slate-900">
                    {course.thumbnailUrl ? (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-linear-to-t from-slate-950/60 via-transparent to-transparent" />
                    <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
                      <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-slate-900">
                        {course.category}
                      </span>
                      {course.isEnrolled ? (
                        <span className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white">
                          Enrolled
                        </span>
                      ) : discountPct > 0 ? (
                        <span className="rounded-full bg-amber-600 px-3 py-1 text-[11px] font-bold text-white">
                          {discountPct}% OFF
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 group-hover:text-[#155EEF]">
                        {course.title}
                      </h2>
                      <p className="mt-1 text-xs font-semibold text-slate-500">
                        {course.instructorName}
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                        {course.description}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                          {course.rating}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {course.studentsCount.toLocaleString("en-IN")}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <PlayCircle className="h-3.5 w-3.5" />
                          {course.totalLessons} lessons
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-slate-900">
                          ₹{course.priceInr.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs text-slate-400 line-through">
                          ₹{course.originalPriceInr.toLocaleString("en-IN")}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-[#004EEB]">
                        {course.isEnrolled ? "Open" : "View details"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
