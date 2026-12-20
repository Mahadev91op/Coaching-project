"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
  Video,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

export default function AdminAcademicsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"syllabus" | "materials" | "assignments" | "tests">("syllabus");
  const [notice, setNotice] = useState<string | null>(null);

  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("DSA");
  const [chapterTitle, setChapterTitle] = useState("Chapter 1 · Foundations");
  const [extra1, setExtra1] = useState("");
  const [extra2, setExtra2] = useState("");
  const [allowDownload, setAllowDownload] = useState(true);
  const [blockScreenshots, setBlockScreenshots] = useState(false);

  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const activeCourseId = courseId || data?.courses[0]?.id || "";

  const addLesson = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/lessons", {
        method: "POST",
        body: JSON.stringify({
          courseId: activeCourseId,
          subjectName: subject.trim() || "Core Curriculum",
          chapterTitle: chapterTitle.trim() || "Chapter 1",
          title: title.trim(),
          videoUrl: extra1.trim() || undefined,
          durationMinutes: Number(extra2) || 30,
        }),
      }),
    onSuccess: () => {
      setTitle("");
      setExtra1("");
      setNotice("Syllabus lesson / video added to Neon DB!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const addMaterial = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/materials", {
        method: "POST",
        body: JSON.stringify({
          courseId: activeCourseId || undefined,
          title: title.trim(),
          subjectName: subject.trim() || "Others",
          chapterTitle: chapterTitle.trim() || undefined,
          externalUrl: extra1.trim() || undefined,
          fileSizeLabel: extra2.trim() || "2.5 MB PDF",
          allowDownload,
          blockScreenshots,
        }),
      }),
    onSuccess: () => {
      setTitle("");
      setExtra1("");
      setNotice("Study material & protection settings saved!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const toggleMaterialMut = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: { allowDownload?: boolean; blockScreenshots?: boolean };
    }) =>
      adminApi(`/api/v1/admin/materials/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: () => {
      setNotice("Material download/screenshot permission updated!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const addAssignment = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/assignments", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          subjectName: subject.trim(),
          dueDateLabel: extra1.trim() || "Due Friday",
          instructions: extra2.trim() || "Complete and submit before deadline.",
        }),
      }),
    onSuccess: () => {
      setTitle("");
      setExtra1("");
      setExtra2("");
      setNotice("Assignment published!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const addTest = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/tests", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          subjectName: subject.trim(),
          durationMinutes: Number(extra1) || 45,
          totalMarks: Number(extra2) || 100,
        }),
      }),
    onSuccess: () => {
      setTitle("");
      setExtra1("");
      setExtra2("");
      setNotice("Online test created!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const removeItem = useMutation({
    mutationFn: ({
      kind,
      id,
    }: {
      kind: "lessons" | "materials" | "assignments" | "tests";
      id: string;
    }) => adminApi(`/api/v1/admin/${kind}/${id}`, { method: "DELETE" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  return (
    <AdminShell
      title="Syllabus, Materials, Assignments & Tests"
      subtitle="Manage Course -> Subject -> Chapter/Topic/Others -> Videos & PDF Download/Screenshot Controls"
    >
      <div className="flex flex-wrap gap-2 rounded-xl border border-[#CBD5E1] bg-white p-1.5 shadow-2xs">
        {(
          [
            { id: "syllabus", label: "Syllabus & Videos", icon: Video },
            { id: "materials", label: "Notes & PDFs", icon: FileText },
            { id: "assignments", label: "Assignments", icon: BookOpen },
            { id: "tests", label: "Tests & Exams", icon: ClipboardCheck },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setNotice(null);
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                tab === t.id
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (tab === "syllabus") addLesson.mutate();
          else if (tab === "materials") addMaterial.mutate();
          else if (tab === "assignments") addAssignment.mutate();
          else addTest.mutate();
        }}
        className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs"
      >
        <h2 className="text-sm font-bold text-slate-900">
          Add{" "}
          {tab === "syllabus"
            ? "Syllabus Video / Lesson"
            : tab === "materials"
              ? "Study Material (Notes / PDF)"
              : tab === "assignments"
                ? "Assignment"
                : "Test"}
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(tab === "syllabus" || tab === "materials") && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Course *</label>
              <select
                value={activeCourseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
              >
                {(data?.courses ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">Subject Name *</label>
              {(tab === "syllabus" || tab === "materials") && (
                <button
                  type="button"
                  onClick={() => setSubject("Others")}
                  className="text-[11px] font-bold text-[#2563EB] hover:underline"
                >
                  Use &quot;Others&quot;
                </button>
              )}
            </div>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. DSA, Algorithms, or Others"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
            />
          </div>

          {(tab === "syllabus" || tab === "materials") && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">
                  Chapter / Topic {tab === "materials" ? "(Optional)" : "*"}
                </label>
                <button
                  type="button"
                  onClick={() => setChapterTitle("Others")}
                  className="text-[11px] font-bold text-[#2563EB] hover:underline"
                >
                  Use &quot;Others&quot;
                </button>
              </div>
              <input
                required={tab === "syllabus"}
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                placeholder="e.g. Chapter 1 · Trees, Topic, or Others"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter title"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              {tab === "syllabus"
                ? "YouTube / Video URL"
                : tab === "materials"
                  ? "PDF / Google Drive URL"
                  : tab === "assignments"
                    ? "Due Date"
                    : "Duration (Minutes)"}
            </label>
            <input
              value={extra1}
              onChange={(e) => setExtra1(e.target.value)}
              placeholder={
                tab === "syllabus"
                  ? "https://youtube.com/..."
                  : tab === "materials"
                    ? "https://drive.google.com/..."
                    : tab === "assignments"
                      ? "Due Friday"
                      : "45"
              }
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              {tab === "syllabus"
                ? "Duration (Mins)"
                : tab === "materials"
                  ? "File Size Label"
                  : tab === "assignments"
                    ? "Instructions"
                    : "Total Marks"}
            </label>
            <input
              value={extra2}
              onChange={(e) => setExtra2(e.target.value)}
              placeholder={
                tab === "syllabus"
                  ? "30"
                  : tab === "materials"
                    ? "2.5 MB PDF"
                    : tab === "assignments"
                      ? "Short instructions"
                      : "100"
              }
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
            />
          </div>
        </div>

        {tab === "materials" && (
          <div className="mt-4 flex flex-wrap gap-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <label className="inline-flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={allowDownload}
                onChange={(e) => setAllowDownload(e.target.checked)}
              />
              Allow Students to Download & Print PDF
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={blockScreenshots}
                onChange={(e) => setBlockScreenshots(e.target.checked)}
              />
              Block Screenshots & Copy (View-Only Protection)
            </label>
          </div>
        )}

        <button
          type="submit"
          className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" /> Publish
        </button>
      </form>

      <div className="divide-y divide-[#F1F5F9] rounded-2xl border border-[#CBD5E1] bg-white shadow-xs">
        {tab === "syllabus" &&
          (data?.lessons ?? []).map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-bold text-slate-900">{l.title}</p>
                <p className="text-xs text-slate-500">
                  Subject: {l.subjectName} · Chapter: {l.chapterTitle} · {l.durationMinutes} mins
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeItem.mutate({ kind: "lessons", id: l.id })}
                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

        {tab === "materials" &&
          (data?.materials ?? []).map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-bold text-slate-900">{m.title}</p>
                <p className="text-xs text-slate-500">
                  Subject: {m.subjectName}
                  {m.chapterTitle ? ` · Chapter: ${m.chapterTitle}` : ""} · {m.fileSizeLabel}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    toggleMaterialMut.mutate({
                      id: m.id,
                      patch: { allowDownload: !m.allowDownload },
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                    m.allowDownload
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {m.allowDownload ? (
                    <>
                      <Download className="h-3.5 w-3.5" /> Download ON
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" /> View Only
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleMaterialMut.mutate({
                      id: m.id,
                      patch: { blockScreenshots: !m.blockScreenshots },
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                    m.blockScreenshots ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {m.blockScreenshots ? "Screenshot Blocked" : "Screenshot Allowed"}
                </button>
                <button
                  type="button"
                  onClick={() => removeItem.mutate({ kind: "materials", id: m.id })}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

        {tab === "assignments" &&
          (data?.assignments ?? []).map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-bold text-slate-900">{a.title}</p>
                <p className="text-xs text-slate-500">
                  {a.subjectName} · {a.dueDateLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeItem.mutate({ kind: "assignments", id: a.id })}
                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

        {tab === "tests" &&
          (data?.tests ?? []).map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-bold text-slate-900">{t.title}</p>
                <p className="text-xs text-slate-500">
                  {t.subjectName} · {t.durationMinutes} mins · {t.totalMarks} marks
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeItem.mutate({ kind: "tests", id: t.id })}
                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
      </div>
    </AdminShell>
  );
}
