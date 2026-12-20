"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Plus, Trash2, Video } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

export default function AdminCoursesPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [instructorName, setInstructorName] = useState("");
  const [category, setCategory] = useState("CS");
  const [priceInr, setPriceInr] = useState("4999");

  const [lessonCourseId, setLessonCourseId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [chapterTitle, setChapterTitle] = useState("Module 1");
  const [youtubeUrl, setYoutubeUrl] = useState("");

  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const createCourse = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/courses", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          instructorName: instructorName.trim(),
          category: category.trim(),
          priceInr: Number(priceInr) || 0,
        }),
      }),
    onSuccess: () => {
      setTitle("");
      setInstructorName("");
      setNotice("Course published to Neon PostgreSQL (visible on Student App & Web)!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const deleteCourse = useMutation({
    mutationFn: (id: string) => adminApi(`/api/v1/admin/courses/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      setNotice("Course deleted.");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const addLesson = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/lessons", {
        method: "POST",
        body: JSON.stringify({
          courseId: lessonCourseId || data?.courses[0]?.id,
          title: lessonTitle.trim(),
          chapterTitle: chapterTitle.trim(),
          durationMinutes: 30,
          videoUrl: youtubeUrl.trim() || undefined,
        }),
      }),
    onSuccess: () => {
      setLessonTitle("");
      setYoutubeUrl("");
      setNotice("Video lesson added to course!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const deleteLesson = useMutation({
    mutationFn: (id: string) => adminApi(`/api/v1/admin/lessons/${id}`, { method: "DELETE" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  return (
    <AdminShell
      title="Courses & Video Lessons"
      subtitle="Create or delete courses and manage chapter-wise YouTube lessons"
    >
      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Create Course */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          createCourse.mutate();
        }}
        className="rounded-2xl border border-[#E2E8F0] bg-white p-6"
      >
        <h2 className="text-sm font-bold text-slate-900">Create New Course</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Course title *"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <input
            required
            value={instructorName}
            onChange={(e) => setInstructorName(e.target.value)}
            placeholder="Instructor name *"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <input
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (CS / Backend)"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <input
            required
            type="number"
            value={priceInr}
            onChange={(e) => setPriceInr(e.target.value)}
            placeholder="Price INR"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            Create Course
          </button>
        </div>
      </form>

      {/* Courses List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(data?.courses ?? []).map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5"
          >
            <div>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB]">
                {c.category}
              </span>
              <h3 className="mt-1.5 text-base font-bold text-slate-900">{c.title}</h3>
              <p className="text-xs text-slate-500">
                {c.instructorName} · ₹{c.priceInr.toLocaleString("en-IN")} · {c.totalLessons}{" "}
                lessons
              </p>
            </div>
            <button
              type="button"
              onClick={() => deleteCourse.mutate(c.id)}
              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
              title="Delete course"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Add Lesson */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addLesson.mutate();
        }}
        className="rounded-2xl border border-[#E2E8F0] bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <Video className="h-4.5 w-4.5 text-[#2563EB]" />
          <h2 className="text-sm font-bold text-slate-900">Add Recorded YouTube Lesson</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={lessonCourseId || data?.courses[0]?.id || ""}
            onChange={(e) => setLessonCourseId(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm outline-none"
          >
            {(data?.courses ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <input
            required
            value={lessonTitle}
            onChange={(e) => setLessonTitle(e.target.value)}
            placeholder="Lesson title *"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            value={chapterTitle}
            onChange={(e) => setChapterTitle(e.target.value)}
            placeholder="Chapter"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="YouTube Unlisted URL"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Lesson
          </button>
        </div>
      </form>

      {/* Lessons List */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">
            All Lessons ({data?.lessons.length ?? 0})
          </h2>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {(data?.lessons ?? []).map((l) => (
            <div key={l.id} className="flex items-center justify-between px-6 py-3 text-sm">
              <div>
                <p className="font-semibold text-slate-900">{l.title}</p>
                <p className="text-xs text-slate-500">
                  {l.chapterTitle} · {l.durationMinutes} min
                </p>
              </div>
              <button
                type="button"
                onClick={() => deleteLesson.mutate(l.id)}
                className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
