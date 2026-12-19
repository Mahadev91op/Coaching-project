"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, ClipboardCheck, FileText, Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

export default function AdminAcademicsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"materials" | "assignments" | "tests">("materials");
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("CS Foundation");
  const [extra1, setExtra1] = useState("");
  const [extra2, setExtra2] = useState("");

  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const addMaterial = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/materials", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          subjectName: subject.trim(),
          externalUrl: extra1.trim() || undefined,
          fileSizeLabel: extra2.trim() || "2.5 MB PDF",
        }),
      }),
    onSuccess: () => {
      setTitle("");
      setExtra1("");
      setNotice("Study material added!");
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
    mutationFn: ({ kind, id }: { kind: "materials" | "assignments" | "tests"; id: string }) =>
      adminApi(`/api/v1/admin/${kind}/${id}`, { method: "DELETE" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  return (
    <AdminShell
      title="Study Materials, Assignments & Tests"
      subtitle="Manage Google Drive PDFs, student assignments, and scheduled exams"
    >
      <div className="flex flex-wrap gap-2 rounded-xl border border-[#CBD5E1] bg-white p-1.5 shadow-2xs">
        {(
          [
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
          if (tab === "materials") addMaterial.mutate();
          else if (tab === "assignments") addAssignment.mutate();
          else addTest.mutate();
        }}
        className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs"
      >
        <h2 className="text-sm font-bold text-slate-900">
          Add {tab === "materials" ? "Study Material" : tab === "assignments" ? "Assignment" : "Test"}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title *"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            value={extra1}
            onChange={(e) => setExtra1(e.target.value)}
            placeholder={
              tab === "materials"
                ? "Google Drive URL"
                : tab === "assignments"
                  ? "Due date (e.g. 24 Dec)"
                  : "Duration (mins, e.g. 45)"
            }
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            value={extra2}
            onChange={(e) => setExtra2(e.target.value)}
            placeholder={
              tab === "materials"
                ? "Size label (e.g. 3.2 MB)"
                : tab === "assignments"
                  ? "Short instructions"
                  : "Total marks (e.g. 100)"
            }
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Publish
          </button>
        </div>
      </form>

      <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-xs">
        {tab === "materials"
          ? (data?.materials ?? []).map((m) => (
              <div key={m.id} className="flex items-center justify-between px-6 py-4 text-sm">
                <div>
                  <p className="font-bold text-slate-900">{m.title}</p>
                  <p className="text-xs text-slate-500">
                    {m.subjectName} · {m.fileSizeLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem.mutate({ kind: "materials", id: m.id })}
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          : tab === "assignments"
            ? (data?.assignments ?? []).map((a) => (
                <div key={a.id} className="flex items-center justify-between px-6 py-4 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-500">
                      {a.subjectName} · {a.dueDateLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem.mutate({ kind: "assignments", id: a.id })}
                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            : (data?.tests ?? []).map((t) => (
                <div key={t.id} className="flex items-center justify-between px-6 py-4 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      {t.subjectName} · {t.durationMinutes} min · {t.totalMarks} marks
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem.mutate({ kind: "tests", id: t.id })}
                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
      </div>
    </AdminShell>
  );
}
