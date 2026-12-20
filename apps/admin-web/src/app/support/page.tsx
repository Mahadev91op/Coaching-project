"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Send } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

export default function AdminSupportPage() {
  const qc = useQueryClient();
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const answerDoubt = useMutation({
    mutationFn: ({ id, teacherReply }: { id: string; teacherReply: string }) =>
      adminApi(`/api/v1/admin/doubts/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ teacherReply }),
      }),
    onSuccess: () => {
      setNotice("Doubt answered & marked resolved!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const replyTicket = useMutation({
    mutationFn: ({ id, reply }: { id: string; reply: string }) =>
      adminApi(`/api/v1/admin/support/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ reply }),
      }),
    onSuccess: () => {
      setNotice("Support ticket replied & resolved!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  return (
    <AdminShell
      title="Student Doubts & Support Tickets"
      subtitle="Respond to academic doubts and support queries live"
    >
      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Doubts */}
        <div className="space-y-3 rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Academic Doubts ({data?.doubts.length ?? 0})
          </h2>
          {(data?.doubts ?? []).map((d) => (
            <div
              key={d.id}
              className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#2563EB]">
                  {d.courseName} · {d.chapterName}
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-slate-700">
                  {d.status}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900">{d.question}</p>
              {d.teacherReply ? (
                <p className="text-xs text-emerald-700">Reply: {d.teacherReply}</p>
              ) : null}
              <div className="flex gap-2">
                <input
                  value={replyText[d.id] ?? ""}
                  onChange={(e) => setReplyText((prev) => ({ ...prev, [d.id]: e.target.value }))}
                  placeholder="Write faculty answer..."
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const ans = (replyText[d.id] ?? "").trim();
                    if (ans) answerDoubt.mutate({ id: d.id, teacherReply: ans });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Send className="h-3 w-3" /> Send
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Support Tickets */}
        <div className="space-y-3 rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Support Tickets ({data?.supportTickets.length ?? 0})
          </h2>
          {(data?.supportTickets ?? []).length === 0 ? (
            <p className="text-xs text-slate-500">No support tickets submitted yet.</p>
          ) : (
            (data?.supportTickets ?? []).map((t) => (
              <div
                key={t.id}
                className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">{t.subject}</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-slate-700">
                    {t.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{t.message}</p>
                {t.reply ? <p className="text-xs text-emerald-700">Reply: {t.reply}</p> : null}
                <div className="flex gap-2">
                  <input
                    value={replyText[t.id] ?? ""}
                    onChange={(e) => setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="Write support reply..."
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const rep = (replyText[t.id] ?? "").trim();
                      if (rep) replyTicket.mutate({ id: t.id, reply: rep });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <Send className="h-3 w-3" /> Reply
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
