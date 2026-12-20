"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Lock,
  MessageSquare,
  PlayCircle,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { InAppVideoPlayer, UniversalMaterialReader } from "@/components/MediaViewer";
import { webApi, webSession } from "@/lib/api";

interface LessonItem {
  id: string;
  subjectName: string;
  chapterTitle: string;
  title: string;
  durationMinutes: number;
  videoUrl: string | null;
  notesSummary: string;
  isCompleted: boolean;
  isLocked: boolean;
  createdAt: string;
}

interface MaterialItem {
  id: string;
  title: string;
  subjectName: string;
  chapterTitle: string | null;
  fileType?: string;
  fileSizeLabel: string;
  externalUrl: string;
  allowDownload: boolean;
  blockScreenshots: boolean;
}

interface CourseLearningPayload {
  course: {
    id: string;
    title: string;
    instructorName: string;
    category: string;
    progressPercent: number;
  } | null;
  lessons: LessonItem[];
  materials: MaterialItem[];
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
  // Syllabus direct-chapter flow: Chapters -> Video Player + Multi-Video Tabs + Related Materials
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  // Materials flow: Subjects -> Chapters -> Universal Reader
  const [matSubject, setMatSubject] = useState<string | null>(null);
  const [matChapter, setMatChapter] = useState<string | null>(null);
  const [viewerMaterial, setViewerMaterial] = useState<MaterialItem | null>(null);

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
          chapterName: selectedChapter || "General",
          question: doubtText.trim(),
        }),
      }),
    onSuccess: () => {
      setDoubtText("");
      void qc.invalidateQueries({ queryKey: ["web-course-learning"] });
    },
  });

  // Direct Chapter grouping (Syllabus -> Chapters directly, with Others at the end only if present)
  const syllabusChapters = useMemo(() => {
    const map = new Map<string, LessonItem[]>();
    for (const l of data?.lessons ?? []) {
      const ch = l.chapterTitle?.trim() || "Others";
      const list = map.get(ch) ?? [];
      list.push(l);
      map.set(ch, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "Others") return 1;
      if (b === "Others") return -1;
      return 0;
    });
  }, [data?.lessons]);

  const chapterLessons = useMemo(() => {
    if (!selectedChapter) return [];
    return syllabusChapters.find(([c]) => c === selectedChapter)?.[1] ?? [];
  }, [selectedChapter, syllabusChapters]);

  const activeLesson = useMemo(() => {
    if (chapterLessons.length === 0) return null;
    return chapterLessons.find((l) => l.id === activeLessonId) ?? chapterLessons[0] ?? null;
  }, [chapterLessons, activeLessonId]);

  const relatedMaterials = useMemo(() => {
    if (!selectedChapter) return [];
    const mats = data?.materials ?? [];
    const matched = mats.filter(
      (m) =>
        m.chapterTitle?.toLowerCase() === selectedChapter.toLowerCase() ||
        (activeLesson && m.subjectName.toLowerCase() === activeLesson.subjectName.toLowerCase()),
    );
    return matched.length > 0 ? matched : mats.slice(0, 3);
  }, [selectedChapter, data?.materials, activeLesson]);

  // Materials hierarchy: Subjects -> Chapters -> Notes
  const materialSubjects = useMemo(() => {
    const map = new Map<string, MaterialItem[]>();
    for (const m of data?.materials ?? []) {
      const sub = m.subjectName?.trim() || "Others";
      const list = map.get(sub) ?? [];
      list.push(m);
      map.set(sub, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "Others") return 1;
      if (b === "Others") return -1;
      return a.localeCompare(b);
    });
  }, [data?.materials]);

  const materialChapters = useMemo(() => {
    if (!matSubject) return [];
    const items = materialSubjects.find(([s]) => s === matSubject)?.[1] ?? [];
    const hasNamedChapter = items.some((m) => m.chapterTitle && m.chapterTitle.trim().length > 0);
    if (!hasNamedChapter) return [];
    const map = new Map<string, MaterialItem[]>();
    for (const m of items) {
      const ch = m.chapterTitle?.trim() || "Others";
      const list = map.get(ch) ?? [];
      list.push(m);
      map.set(ch, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "Others") return 1;
      if (b === "Others") return -1;
      return 0;
    });
  }, [matSubject, materialSubjects]);

  const visibleMaterials = useMemo(() => {
    if (!matSubject) return [];
    const items = materialSubjects.find(([s]) => s === matSubject)?.[1] ?? [];
    if (matSubject === "Others" || materialChapters.length === 0) return items;
    if (!matChapter) return [];
    return materialChapters.find(([c]) => c === matChapter)?.[1] ?? [];
  }, [matSubject, matChapter, materialSubjects, materialChapters]);

  return (
    <PortalShell
      title={data?.course?.title ? `${data.course.title} · Learning` : "My Learning"}
      subtitle={
        data?.course
          ? `${data.course.instructorName} · ${data.course.progressPercent}% Complete`
          : "Syllabus, Materials, Tasks & Doubts"
      }
    >
      <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-blue-100 bg-white p-1.5 shadow-2xs">
        {(
          [
            { id: "syllabus", label: "Syllabus & Videos", icon: BookOpen },
            { id: "materials", label: "Materials & Notes", icon: FileText },
            { id: "tasks", label: "Assignments", icon: ClipboardCheck },
            { id: "doubts", label: "Doubts", icon: MessageSquare },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all active:scale-95 ${
                active
                  ? "bg-gradient-to-r from-[#155EEF] to-[#2563EB] text-white shadow-sm"
                  : "text-slate-600 hover:bg-blue-50/70 hover:text-[#1D4ED8]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {isLoading || !data ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : !data.course ? (
        <div className="rounded-2xl border border-blue-100 bg-white p-8 text-center">
          <p className="text-base font-bold text-slate-900">No active course selected</p>
          <p className="mt-1 text-sm text-slate-500">
            Select or buy a course to view its syllabus and materials.
          </p>
        </div>
      ) : tab === "syllabus" ? (
        <div className="space-y-5">
          {!selectedChapter ? (
            /* Direct Chapters Grid right after clicking Syllabus */
            syllabusChapters.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No chapters published yet for this course.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {syllabusChapters.map(([chName, lessons]) => {
                  const doneCount = lessons.filter((l) => l.isCompleted).length;
                  return (
                    <button
                      key={chName}
                      type="button"
                      onClick={() => {
                        setSelectedChapter(chName);
                        setActiveLessonId(lessons[0]?.id ?? null);
                      }}
                      className="group flex items-center justify-between rounded-2xl border border-blue-100 bg-white p-5 text-left shadow-2xs transition-all hover:border-[#2563EB] hover:shadow-md active:scale-[0.98]"
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                            chName === "Others"
                              ? "bg-amber-50 text-amber-600"
                              : "bg-blue-50 text-[#2563EB]"
                          }`}
                        >
                          <FolderOpen className="h-5 w-5" />
                        </span>
                        <div>
                          <span className="text-[10px] font-bold uppercase text-[#2563EB]">
                            {lessons[0]?.subjectName || "Chapter"}
                          </span>
                          <p className="mt-0.5 text-base font-bold text-slate-900">{chName}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {lessons.length} videos · {doneCount}/{lessons.length} completed
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#2563EB]" />
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            /* Selected Chapter: In-Page Ad-Free Video Player + Multi-Video Switcher + Mark Complete + Related Materials */
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-white px-4 py-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChapter(null);
                    setActiveLessonId(null);
                  }}
                  className="inline-flex items-center gap-1.5 font-bold text-[#155EEF] hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" /> All Chapters
                </button>
                <span className="font-bold text-slate-800">{selectedChapter}</span>
              </div>

              {activeLesson ? (
                <div className="space-y-4">
                  <InAppVideoPlayer
                    videoUrl={activeLesson.isLocked ? null : activeLesson.videoUrl}
                    title={activeLesson.title}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-5">
                    <div>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB]">
                        {activeLesson.subjectName} · {activeLesson.durationMinutes} min
                      </span>
                      <h2 className="mt-2 text-lg font-bold text-slate-900">
                        {activeLesson.title}
                      </h2>
                      {activeLesson.notesSummary ? (
                        <p className="mt-1 text-sm text-slate-600">{activeLesson.notesSummary}</p>
                      ) : null}
                    </div>
                    {!activeLesson.isLocked ? (
                      <button
                        type="button"
                        onClick={() => completeMutation.mutate(activeLesson.id)}
                        disabled={completeMutation.isPending}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all active:scale-95 ${
                          activeLesson.isCompleted
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {activeLesson.isCompleted ? "Lesson Completed ✓" : "Mark Lesson Complete"}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* Multi-Video Switcher Tabs when Chapter has 1+ Videos */}
              <div className="rounded-2xl border border-blue-100 bg-white p-5">
                <h3 className="mb-3 text-sm font-bold text-slate-900">
                  Videos in {selectedChapter} ({chapterLessons.length})
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {chapterLessons.map((lesson, idx) => {
                    const isPlaying = activeLesson?.id === lesson.id;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setActiveLessonId(lesson.id)}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all active:scale-[0.98] ${
                          isPlaying
                            ? "border-[#2563EB] bg-[#EFF6FF]"
                            : "border-slate-200 bg-white hover:border-blue-200"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-[#2563EB]">
                            {lesson.isLocked ? (
                              <Lock className="h-4 w-4 text-slate-400" />
                            ) : lesson.isCompleted ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <PlayCircle className="h-4 w-4" />
                            )}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              Video {idx + 1}: {lesson.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {lesson.durationMinutes} min
                            </p>
                          </div>
                        </div>
                        {isPlaying ? (
                          <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[10px] font-bold text-white">
                            Playing
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Related Study Materials right below the Chapter Video */}
              <div className="rounded-2xl border border-blue-100 bg-white p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <FileText className="h-4 w-4 text-[#2563EB]" />
                  Related Study Materials (PDF, Images, PPT & Notes)
                </h3>
                {relatedMaterials.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No study materials linked to this chapter.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {relatedMaterials.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setViewerMaterial(m)}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition-all hover:border-[#2563EB]"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">{m.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {m.fileSizeLabel} · {m.allowDownload ? "Downloadable" : "View Only"}
                          </p>
                        </div>
                        <Eye className="h-4 w-4 shrink-0 text-[#2563EB]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : tab === "materials" ? (
        <div className="space-y-4">
          {matSubject ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-white px-4 py-2.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  if (matChapter) setMatChapter(null);
                  else setMatSubject(null);
                }}
                className="inline-flex items-center gap-1 font-bold text-[#155EEF] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => {
                  setMatSubject(null);
                  setMatChapter(null);
                }}
                className="font-semibold text-slate-500"
              >
                Material Subjects
              </button>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-bold text-[#155EEF]">{matSubject}</span>
              {matChapter ? (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-bold text-[#155EEF]">{matChapter}</span>
                </>
              ) : null}
            </div>
          ) : null}

          {!matSubject ? (
            materialSubjects.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No study materials uploaded yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {materialSubjects.map(([subName, items]) => (
                  <button
                    key={subName}
                    type="button"
                    onClick={() => {
                      setMatSubject(subName);
                      setMatChapter(null);
                    }}
                    className="group flex items-center justify-between rounded-2xl border border-blue-100 bg-white p-5 text-left shadow-2xs transition-all hover:border-[#2563EB] active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                          subName === "Others"
                            ? "bg-amber-50 text-amber-600"
                            : "bg-emerald-50 text-emerald-600"
                        }`}
                      >
                        <FileText className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-base font-bold text-slate-900">{subName}</p>
                        <p className="text-xs text-slate-500">{items.length} notes / PDFs</p>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-[#2563EB]" />
                  </button>
                ))}
              </div>
            )
          ) : matSubject !== "Others" && materialChapters.length > 0 && !matChapter ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {materialChapters.map(([chName, items]) => (
                <button
                  key={chName}
                  type="button"
                  onClick={() => setMatChapter(chName)}
                  className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white p-5 text-left shadow-2xs transition-all hover:border-[#2563EB] active:scale-[0.98]"
                >
                  <div>
                    <p className="text-base font-bold text-slate-900">{chName}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{items.length} notes / PDFs</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-400" />
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {visibleMaterials.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-2xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB]">
                        {m.subjectName}
                      </span>
                      {m.blockScreenshots ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                          <ShieldAlert className="h-3 w-3" /> Protected
                        </span>
                      ) : null}
                      {!m.allowDownload ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                          <Lock className="h-3 w-3" /> View Only
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm font-bold text-slate-900">{m.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {m.chapterTitle ? `${m.chapterTitle} · ` : ""}
                      {m.fileSizeLabel}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewerMaterial(m)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1D4ED8]"
                    >
                      <Eye className="h-3.5 w-3.5" /> Read In-App
                    </button>
                    {m.allowDownload ? (
                      <a
                        href={m.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        download
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF6FF] px-3.5 py-2 text-xs font-bold text-[#2563EB]"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </a>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === "tasks" ? (
        <div className="space-y-4">
          {data.assignments.map((a) => (
            <div key={a.id} className="rounded-2xl border border-blue-100 bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                  {a.status.toUpperCase()}
                </span>
                <span className="text-xs text-slate-500">{a.dueDateLabel}</span>
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900">{a.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{a.instructions}</p>
              {a.status === "pending" ? (
                <div className="mt-4 flex gap-2">
                  <input
                    value={submissionDraft[a.id] ?? ""}
                    onChange={(e) => setSubmissionDraft((p) => ({ ...p, [a.id]: e.target.value }))}
                    placeholder="Paste your assignment link or summary..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = submissionDraft[a.id]?.trim();
                      if (val) submitTask.mutate({ id: a.id, text: val });
                    }}
                    className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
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
          <div className="rounded-2xl border border-blue-100 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">
              Ask a doubt about {data.course.title}
            </h3>
            <div className="mt-3 flex gap-2">
              <input
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                placeholder="Write your question clearly..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB]"
              />
              <button
                type="button"
                disabled={doubtText.trim().length < 5}
                onClick={() => askDoubt.mutate()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> Ask
              </button>
            </div>
          </div>
          {data.doubts.map((d) => (
            <div key={d.id} className="rounded-2xl border border-blue-100 bg-white p-5">
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                {d.status.toUpperCase()}
              </span>
              <p className="mt-2 text-sm font-bold text-slate-900">{d.question}</p>
              {d.teacherReply ? (
                <p className="mt-2 rounded-xl bg-blue-50 p-3 text-xs text-slate-700">
                  <strong>Faculty:</strong> {d.teacherReply}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {/* In-Page Universal PDF / Image / PPT / Drive Reader Modal */}
      {viewerMaterial ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{viewerMaterial.title}</h3>
                <p className="text-xs text-slate-500">
                  {viewerMaterial.subjectName} · {viewerMaterial.fileSizeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewerMaterial(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <UniversalMaterialReader
              title={viewerMaterial.title}
              url={viewerMaterial.externalUrl}
              fileType={viewerMaterial.fileType}
              fileSizeLabel={viewerMaterial.fileSizeLabel}
              allowDownload={viewerMaterial.allowDownload}
              blockScreenshots={viewerMaterial.blockScreenshots}
            />
          </div>
        </div>
      ) : null}
    </PortalShell>
  );
}
