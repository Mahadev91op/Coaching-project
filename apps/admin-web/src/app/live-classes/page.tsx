"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Plus, Radio, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

export default function AdminLiveClassesPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Backend Engineering");
  const [instructorName, setInstructorName] = useState("Prof. Kavita Rao");
  const [scheduleLabel, setScheduleLabel] = useState("Today · 6:30 PM IST");
  const [youtubeLiveUrl, setYoutubeLiveUrl] = useState("");

  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const createLive = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/live-classes", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          topic: subject.trim(),
          instructorName: instructorName.trim(),
          scheduledLabel: scheduleLabel.trim(),
          streamUrl: youtubeLiveUrl.trim() || undefined,
          status: "upcoming",
        }),
      }),
    onSuccess: () => {
      setTitle("");
      setYoutubeLiveUrl("");
      setNotice("Live class scheduled in Neon PostgreSQL!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "live" | "upcoming" | "recorded" }) =>
      adminApi(`/api/v1/admin/live-classes/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  const removeLive = useMutation({
    mutationFn: (id: string) => adminApi(`/api/v1/admin/live-classes/${id}`, { method: "DELETE" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  return (
    <AdminShell
      title="Live Classes Control"
      subtitle="Schedule YouTube Live sessions, toggle live status, and manage class history"
    >
      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createLive.mutate();
        }}
        className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <Radio className="h-4.5 w-4.5 text-[#2563EB]" />
          <h2 className="text-sm font-bold text-slate-900">Schedule New Live Class</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Session title *"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <input
            required
            value={scheduleLabel}
            onChange={(e) => setScheduleLabel(e.target.value)}
            placeholder="Time (e.g. Today 6:30 PM)"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <input
            value={youtubeLiveUrl}
            onChange={(e) => setYoutubeLiveUrl(e.target.value)}
            placeholder="YouTube Live URL"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            Schedule
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {(data?.liveClasses ?? []).map((cls) => (
          <div
            key={cls.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-xs"
          >
            <div>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB]">
                {cls.topic}
              </span>
              <h3 className="mt-1.5 text-base font-bold text-slate-900">{cls.title}</h3>
              <p className="text-xs text-slate-500">
                {cls.instructorName} · {cls.scheduledLabel}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {(["live", "upcoming", "recorded"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus.mutate({ id: cls.id, status: st })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    cls.status === st
                      ? "bg-[#2563EB] text-white"
                      : "border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {st}
                </button>
              ))}
              <button
                type="button"
                onClick={() => removeLive.mutate(cls.id)}
                className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
