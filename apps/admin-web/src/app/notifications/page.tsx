"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle2, Plus, Star, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

export default function AdminNotificationsPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<"announcement" | "live" | "test" | "fee">(
    "announcement",
  );
  const [notice, setNotice] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const publish = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/notifications", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), body: body.trim(), category }),
      }),
    onSuccess: () => {
      setTitle("");
      setBody("");
      setNotice("Announcement published live to Student App & Website!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const deleteNotif = useMutation({
    mutationFn: (id: string) => adminApi(`/api/v1/admin/notifications/${id}`, { method: "DELETE" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  const deleteReview = useMutation({
    mutationFn: (id: string) => adminApi(`/api/v1/admin/reviews/${id}`, { method: "DELETE" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  return (
    <AdminShell
      title="Announcements & Website Reviews"
      subtitle="Push announcements to all students and moderate website reviews"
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
          publish.mutate();
        }}
        className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <Bell className="h-4.5 w-4.5 text-[#2563EB]" />
          <h2 className="text-sm font-bold text-slate-900">Send New Announcement</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title *"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Message body *"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none sm:col-span-2"
          />
          <div className="flex gap-2">
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as "announcement" | "live" | "test" | "fee")
              }
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm outline-none"
            >
              <option value="announcement">Announcement</option>
              <option value="live">Live</option>
              <option value="test">Test</option>
              <option value="fee">Fee</option>
            </select>
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white"
            >
              <Plus className="h-4 w-4" /> Send
            </button>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Sent Announcements ({data?.notifications.length ?? 0})
          </h2>
          {(data?.notifications ?? []).map((n) => (
            <div
              key={n.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{n.title}</p>
                <p className="mt-0.5 text-xs text-slate-600">{n.body}</p>
              </div>
              <button
                type="button"
                onClick={() => deleteNotif.mutate(n.id)}
                className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="space-y-3 rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Student Website Reviews ({data?.reviews.length ?? 0})
          </h2>
          {(data?.reviews ?? []).map((r) => (
            <div
              key={r.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
            >
              <div>
                <p className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  {r.reviewerName}
                  <span className="inline-flex items-center gap-0.5 text-xs text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> {r.rating}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{r.comment}</p>
              </div>
              <button
                type="button"
                onClick={() => deleteReview.mutate(r.id)}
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
