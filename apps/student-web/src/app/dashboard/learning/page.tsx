"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  Lock,
  MessageSquare,
  PlayCircle,
  Send,
} from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { webApi, webSession } from "@/lib/api";

interface CourseLearningPayload {
  course: {
    id: string;
    title: string;
    instructorName: string;
    category: string;
    progressPercent: number;
  } | null;
  lessons: Array<{
    id: string;
    chapterTitle: string;
    title: string;
    durationMinutes: number;
    videoUrl: string | null;
    notesSummary: string;
    isCompleted: boolean;
    isLocked: boolean;
    createdAt: string;
  }>;
  materials: Array<{
    id: string;
    title: string;
    subjectName: string;
    fileSizeLabel: string;
    externalUrl: string;
  }>;
  assignments: Array<{
    id: string;
    title: string;
    subjectName: string;
    instructions: string;
    dueDateLabel: string;
    status: string;
  }>;
  doubts: Array<{
    id: string;
    chapterName: string;
    question: string;
    status: string;
    teacherReply: string | null;
  }>;
}

type LearningTab = "syllabus" | "materials" | "tasks" | "doubts";

export default function WebLearningPage() {
  const qc = useQueryClient();
  const activeCourseId = webSession.getCourseId();

  const [tab, setTab] = useState<LearningTab>("syllabus");
  const [doubtText, setDoubtText] = useState("");
  const [submissionDraft, setSubmissionDraft] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["web-course-learning", activeCourseId],
    queryFn: () => webApi<CourseLearningPayload>("/api/v1/student/course-learning"),
  });

  const completeMutation = useMutation({
    mutationFn: (lessonId: string) =>
      webApi(`/api/v1/student/lessons/${lessonId}/complete`, { method: "POST" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["web-course-learning"] });
      void qc.invalidateQueries({ queryKey: ["web-dashboard"] });
    },
  });

  const submitTask = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) =>
      webApi(`/api/v1/student/assignments/${id}/submit`, {
        method: "POST",
        body: JSON.stringify({ submissionText: text }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["web-course-learning"] });
      void qc.invalidateQueries({ queryKey: ["web-dashboard"] });
    },
  });

  const askDoubt = useMutation({
    mutationFn: () =>
      webApi("/api/v1/student/doubts", {
        method: "POST",
        body: JSON.stringify({
          courseName: data?.course?.title ?? "Course",
          chapterName: "General",
          question: doubtText.trim(),
        }),
      }),
    onSuccess: () => {
      setDoubtText("");
      void qc.invalidateQueries({ queryKey: ["web-course-learning"] });
    },
  });

  const chapters = useMemo(() => {
    const map = new Map<string, CourseLearningPayload["lessons"]>();
    for (const lesson of data?.lessons ?? []) {
      const list = map.get(lesson.chapterTitle) ?? [];
      list.push(lesson);
      map.set(lesson.chapterTitle, list);
    }
    return Array.from(map.entries());
  }, [data?.lessons]);

  return (
    <PortalShell
      title={data?.course?.title ?? "Course Syllabus & Learning"}
      subtitle={
        data?.course
          ? `${data.course.instructorName} · ${data.course.progressPercent}% completed`
          : "Syllabus, video lectures, study materials, tasks & doubts"
      }
    >
      {/* 4 Single-Course Sub-Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-blue-100 bg-white p-2 shadow-2xs">
        {(
          [
            { id: "syllabus", label: "Syllabus & Videos", icon: BookOpen },
            { id: "materials", label: "Study Materials (PDF)", icon: FileText },
            { id: "tasks", label: "Assignments & Tasks", icon: ClipboardCheck },
            { id: "doubts", label: "Course Doubts", icon: MessageSquare },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                active
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : !data?.course ? (
        <div className="rounded-2xl border border-blue-100 bg-white p-8 text-center text-sm text-slate-500">
          Select or buy a course to view its syllabus and materials.
        </div>
      ) : tab === "syllabus" ? (
        <div className="space-y-6">
          {chapters.map(([chapterTitle, lessons]) => (
            <div
              key={chapterTitle}
              className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-2xs"
            >
              <div className="border-b border-blue-50 bg-[#F8FBFF] px-6 py-4">
                <h2 className="text-base font-bold text-slate-900">{chapterTitle}</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {lessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                        {lesson.isLocked ? (
                          <Lock className="h-4 w-4 text-slate-400" />
                        ) : lesson.isCompleted ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <PlayCircle className="h-4 w-4" />
                        )}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{lesson.title}</p>
                        <p className="text-xs text-slate-500">
                          {lesson.durationMinutes} min · Added{" "}
                          {new Date(lesson.createdAt).toLocaleDateString("en-IN")}
                        </p>
                        {lesson.notesSummary ? (
                          <p className="mt-1 text-xs text-slate-600">{lesson.notesSummary}</p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {lesson.videoUrl && !lesson.isLocked ? (
                        <a
                          href={lesson.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-blue-200 bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100"
                        >
                          Watch Video
                        </a>
                      ) : null}
                      {!lesson.isLocked ? (
                        <button
                          type="button"
                          onClick={() => completeMutation.mutate(lesson.id)}
                          disabled={completeMutation.isPending}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                            lesson.isCompleted
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                          }`}
                        >
                          {lesson.isCompleted ? "Completed ✓" : "Mark Complete"}
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : tab === "materials" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.materials.map((m) => (
            <a
              key={m.id}
              href={m.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-2xs transition-colors hover:border-[#2563EB]"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{m.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {m.subjectName} · {m.fileSizeLabel}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF6FF] px-3 py-2 text-xs font-bold text-[#2563EB]">
                <Download className="h-4 w-4" />
                Open PDF
              </span>
            </a>
          ))}
        </div>
      ) : tab === "tasks" ? (
        <div className="space-y-4">
          {data.assignments.map((a) => (
            <div
              key={a.id}
              className="space-y-3 rounded-2xl border border-blue-100 bg-white p-6 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">{a.title}</h3>
                <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-bold text-[#2563EB]">
                  {a.status}
                </span>
              </div>
              <p className="text-xs text-slate-500">{a.dueDateLabel}</p>
              <p className="text-sm text-slate-600">{a.instructions}</p>
              {a.status === "pending" ? (
                <div className="flex gap-2">
                  <input
                    value={submissionDraft[a.id] ?? ""}
                    onChange={(e) =>
                      setSubmissionDraft((prev) => ({ ...prev, [a.id]: e.target.value }))
                    }
                    placeholder="Paste your assignment link or answer..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const text = (submissionDraft[a.id] ?? "").trim();
                      if (text) submitTask.mutate({ id: a.id, text });
                    }}
                    className="shrink-0 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
                  >
                    Submit
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (doubtText.trim().length >= 3) askDoubt.mutate();
            }}
            className="space-y-3 rounded-2xl border border-blue-100 bg-white p-6 shadow-2xs"
          >
            <h3 className="text-sm font-bold text-slate-900">Ask a Doubt ({data.course.title})</h3>
            <textarea
              rows={3}
              value={doubtText}
              onChange={(e) => setDoubtText(e.target.value)}
              placeholder="Write your question for the faculty..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
            />
            <button
              type="submit"
              disabled={askDoubt.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white"
            >
              <Send className="h-3.5 w-3.5" />
              {askDoubt.isPending ? "Posting..." : "Post Doubt"}
            </button>
          </form>

          {data.doubts.map((d) => (
            <div
              key={d.id}
              className="space-y-2 rounded-2xl border border-blue-100 bg-white p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#2563EB]">{d.chapterName}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                  {d.status}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900">{d.question}</p>
              {d.teacherReply ? (
                <p className="text-xs font-medium text-emerald-700">Reply: {d.teacherReply}</p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
