"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Compass, Layers, Play } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { webApi, webSession } from "@/lib/api";

interface EnrolledCourseItem {
  enrollmentId: string;
  courseId: string;
  title: string;
  instructorName: string;
  category: string;
  thumbnailUrl: string | null;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
}

/**
 * Multi-Course Selector (Web parity with Mobile /select-course).
 * Shown when a student is enrolled in 2+ courses so they can pick which course dashboard to open.
 */
export default function SelectCoursePage() {
  const router = useRouter();
  const qc = useQueryClient();
  const userId = webSession.getUserId();

  useEffect(() => {
    if (!userId) router.replace("/login");
  }, [router, userId]);

  const { data: courses, isLoading } = useQuery({
    queryKey: ["web-select-course-enrollments", userId],
    queryFn: () => webApi<EnrolledCourseItem[]>("/api/v1/student/enrollments"),
    enabled: Boolean(userId),
  });

  const handleOpenCourse = (courseId: string) => {
    webSession.setCourseId(courseId);
    qc.invalidateQueries({ queryKey: ["web-dashboard"] }).catch(() => undefined);
    router.push("/dashboard");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F8FF] text-slate-900">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#1D4ED8]">
              <Layers className="h-3.5 w-3.5" />
              Your Enrolled Batches
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Choose a course dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Select any enrolled course below to open its dedicated lessons, tests, attendance, and
              notes.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-bold text-[#1D4ED8] hover:bg-[#EFF6FF]"
          >
            <Compass className="h-4 w-4" />
            <span>Explore More Courses</span>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : !courses || courses.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-blue-100 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
              <BookOpen className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">First of all, buy a course</h2>
            <p className="mt-2 text-sm text-slate-600">
              You haven&apos;t enrolled in any course yet. Browse our batches and enroll to unlock
              your dashboard.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <span>Browse Courses</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/account"
                className="rounded-xl border border-blue-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF]"
              >
                My Account
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <button
                key={course.courseId}
                type="button"
                onClick={() => handleOpenCourse(course.courseId)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-blue-100 bg-white text-left shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#2563EB] hover:shadow-xl hover:shadow-blue-900/5"
              >
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  {course.thumbnailUrl ? (
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : null}
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8]">
                    {course.category}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h2 className="line-clamp-2 text-base font-bold text-slate-900 group-hover:text-[#2563EB]">
                      {course.title}
                    </h2>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {course.instructorName}
                    </p>
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-600">
                          {course.completedLessons}/{course.totalLessons} lessons
                        </span>
                        <span className="text-[#2563EB]">{course.progressPercent}%</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-blue-50">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#0EA5E9]"
                          style={{ width: `${Math.max(4, course.progressPercent)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs font-bold text-[#2563EB]">
                    <span className="inline-flex items-center gap-1.5">
                      <Play className="h-3.5 w-3.5" />
                      Open Course Dashboard
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
