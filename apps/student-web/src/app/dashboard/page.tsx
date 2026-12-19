"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Play,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { webApi, webSession } from "@/lib/api";

interface HomePayload {
  student: { fullName: string; rollNumber: string | null };
  enrolledCount: number;
  activeCourse: {
    id: string;
    title: string;
    instructorName: string;
    category: string;
    thumbnailUrl: string | null;
    progressPercent: number;
    completedLessons: number;
    totalLessons: number;
  } | null;
  continueCourses: Array<{
    id: string;
    title: string;
    instructorName: string;
    progressPercent: number;
    completedLessons: number;
    totalLessons: number;
  }>;
  metrics: {
    progressPercent: number;
    pendingTasks: number;
    dueTests: number;
  };
  todaySchedule: Array<{
    id: string;
    timeLabel: string;
    subjectName: string;
    instructorName: string;
    roomLabel: string;
  }>;
  courseOverviewStats?: {
    lessonsCompleted: number;
    totalLessons: number;
    attendancePercent: number;
    testsCompleted: number;
    avgTestScore: number;
  };
  latestLessons?: Array<{
    id: string;
    chapterTitle: string;
    title: string;
    durationMinutes: number;
    isCompleted: boolean;
    createdAt: string;
  }>;
  announcements: Array<{
    id: string;
    title: string;
    body: string;
    timeLabel: string;
  }>;
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const userId = webSession.getUserId();
  const courseId = webSession.getCourseId();

  const { data, isLoading } = useQuery({
    queryKey: ["web-dashboard", userId, courseId],
    queryFn: () => webApi<HomePayload>("/api/v1/student/home"),
  });

  useEffect(() => {
    if (data && data.enrolledCount > 1 && !webSession.getCourseId()) {
      router.replace("/select-course");
    }
  }, [data, router]);

  const activeCourse = data?.activeCourse ?? null;
  const latestUpdate = data?.announcements[0] ?? null;

  return (
    <PortalShell
      title={`Welcome back, ${data?.student.fullName.split(" ")[0] ?? "Student"}`}
      subtitle={new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "short",
      })}
      studentName={data?.student.fullName}
      rollNumber={data?.student.rollNumber}
    >
      {isLoading || !data ? (
        <div className="space-y-6">
          <div className="h-56 animate-pulse rounded-2xl bg-white" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        </div>
      ) : data.enrolledCount === 0 ? (
        <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-white">
            <Play className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-zinc-900">First of all, buy a course</h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            You haven&apos;t enrolled in any batch yet. Buy a course first to unlock your learning
            dashboard, live classes, PDF notes, and mock tests.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-zinc-800"
            >
              <span>Browse &amp; Buy a Course</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/account"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold text-zinc-800 transition-all hover:bg-zinc-50"
            >
              <span>Manage Profile &amp; Settings</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Enrolled Course Hero Card */}
          {activeCourse ? (
            <div className="relative overflow-hidden rounded-2xl bg-[#0B162C] text-white shadow-md">
              {activeCourse.thumbnailUrl ? (
                <img
                  src={activeCourse.thumbnailUrl}
                  alt={activeCourse.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-35"
                />
              ) : null}
              <div className="relative flex flex-col justify-between gap-6 bg-linear-to-r from-[#0B162C]/95 via-[#0B162C]/80 to-[#155EEF]/65 p-6 sm:p-8 lg:flex-row lg:items-center">
                <div className="space-y-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Enrolled · {activeCourse.category}
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight">{activeCourse.title}</h2>
                  <p className="text-sm text-blue-100">
                    {activeCourse.instructorName} · {activeCourse.completedLessons}/
                    {activeCourse.totalLessons} lessons completed
                  </p>
                  {latestUpdate ? (
                    <p className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-slate-200">
                      <Sparkles className="h-3.5 w-3.5 text-blue-300" />
                      New: {latestUpdate.title}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/dashboard/learning"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0B162C] transition-all hover:bg-slate-100 active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Continue Learning
                  </Link>
                  {data.enrolledCount > 1 ? (
                    <Link
                      href="/select-course"
                      className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-white/20"
                    >
                      Switch Course
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          {/* 3 Equal Stat Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Link
              href="/dashboard/learning"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#155EEF]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF4FF] text-[#155EEF]">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <span className="text-xs font-semibold text-slate-400">View →</span>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {data.metrics.progressPercent}%
              </p>
              <p className="text-xs font-medium text-slate-500">Course Progress</p>
            </Link>

            <Link
              href="/dashboard/assignments"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-amber-500"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <ClipboardCheck className="h-4 w-4" />
                </span>
                <span className="text-xs font-semibold text-slate-400">View →</span>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {data.metrics.pendingTasks}
              </p>
              <p className="text-xs font-medium text-slate-500">Pending Tasks</p>
            </Link>

            <Link
              href="/dashboard/tests"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-emerald-600"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Calendar className="h-4 w-4" />
                </span>
                <span className="text-xs font-semibold text-slate-400">View →</span>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">{data.metrics.dueTests}</p>
              <p className="text-xs font-medium text-slate-500">Tests Due</p>
            </Link>
          </div>

          {/* Progress Overview Graph & New Video Lectures (Single-Course Scoped) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-2xs lg:col-span-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Progress Overview</h3>
                <Link
                  href="/dashboard/learning"
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Open Syllabus →
                </Link>
              </div>
              <div className="mt-5 space-y-4">
                {[
                  {
                    label: "Syllabus Completion",
                    pct: data.metrics.progressPercent,
                    bar: "bg-[#2563EB]",
                  },
                  {
                    label: "Class Attendance",
                    pct: data.courseOverviewStats?.attendancePercent ?? 92,
                    bar: "bg-emerald-500",
                  },
                  {
                    label: "Test Score Average",
                    pct: data.courseOverviewStats?.avgTestScore ?? 0,
                    bar: "bg-amber-500",
                  },
                ].map((item) => (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600">{item.label}</span>
                      <span className="text-slate-900">{item.pct}%</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${item.bar}`}
                        style={{ width: `${Math.max(4, item.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-2xs lg:col-span-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">New Video Lectures</h3>
                <Link
                  href="/dashboard/learning"
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  All Videos →
                </Link>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {(data.latestLessons ?? []).length === 0 ? (
                  <p className="py-6 text-xs text-slate-500">
                    New video lectures for this course will appear here.
                  </p>
                ) : (
                  (data.latestLessons ?? []).slice(0, 4).map((lesson) => (
                    <Link
                      key={lesson.id}
                      href="/dashboard/learning"
                      className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-[#F8FBFF]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {lesson.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {lesson.chapterTitle} · {lesson.durationMinutes} min ·{" "}
                          {new Date(lesson.createdAt).toLocaleDateString("en-IN")}
                        </p>
                      </div>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
                        <Play className="h-3.5 w-3.5 fill-current" />
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Schedule & Announcements */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-bold text-slate-900">Today&apos;s Schedule</h3>
              <div className="mt-4 divide-y divide-slate-100">
                {data.todaySchedule.map((slot) => (
                  <div key={slot.id} className="flex items-center gap-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#EFF4FF] px-2.5 py-1.5 text-xs font-bold text-[#155EEF]">
                      <Clock className="h-3.5 w-3.5" />
                      {slot.timeLabel}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{slot.subjectName}</p>
                      <p className="text-xs text-slate-500">
                        {slot.instructorName} · {slot.roomLabel}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Recent Announcements</h3>
                <Link
                  href="/dashboard/notifications"
                  className="text-xs font-semibold text-[#155EEF] hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {data.announcements.map((a) => (
                  <div key={a.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                      <span className="text-xs text-slate-400">{a.timeLabel}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
