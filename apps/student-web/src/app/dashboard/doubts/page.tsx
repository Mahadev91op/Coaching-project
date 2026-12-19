"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { QueryEmpty, QueryError, QueryLoading } from "@/components/ui/QueryState";
import { webApi, webSession } from "@/lib/api";

interface DoubtItem {
  id: string;
  courseName: string;
  chapterName: string;
  question: string;
  status: string;
  teacherName: string | null;
  teacherReply: string | null;
}

export default function WebDoubtsPage() {
  const qc = useQueryClient();
  const courseId = webSession.getCourseId();
  const [question, setQuestion] = useState("");
  const [chapterName, setChapterName] = useState("");

  const { data: homeData } = useQuery({
    queryKey: ["web-student-home", courseId],
    queryFn: () =>
      webApi<{ activeCourse?: { title?: string } | null }>("/api/v1/student/home"),
  });

  const activeCourseName = homeData?.activeCourse?.title ?? "Enrolled Course";

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["web-doubts", courseId],
    queryFn: () => webApi<DoubtItem[]>("/api/v1/student/doubts"),
  });

  const postMutation = useMutation({
    mutationFn: () =>
      webApi("/api/v1/student/doubts", {
        method: "POST",
        body: JSON.stringify({
          courseName: activeCourseName,
          chapterName: chapterName.trim() || "General",
          question: question.trim(),
        }),
      }),
    onSuccess: () => {
      setQuestion("");
      setChapterName("");
      void qc.invalidateQueries({ queryKey: ["web-doubts", courseId] });
    },
  });

  return (
    <PortalShell title="Doubts & Discussion" subtitle={`Ask faculty · ${activeCourseName}`}>
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-bold text-slate-900">Ask a doubt</h2>
        <input
          type="text"
          value={chapterName}
          onChange={(e) => setChapterName(e.target.value)}
          placeholder="Topic / Chapter name (optional)"
          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
        />
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Type your question clearly (min 5 characters)..."
          rows={3}
          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
        />
        {postMutation.isError && (
          <p className="mt-2 text-xs font-medium text-rose-600">
            {postMutation.error instanceof Error
              ? postMutation.error.message
              : "Could not post doubt."}
          </p>
        )}
        <button
          type="button"
          disabled={question.trim().length < 5 || postMutation.isPending}
          onClick={() => postMutation.mutate()}
          className="mt-3 rounded-xl bg-[#155EEF] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {postMutation.isPending ? "Posting..." : "Post Doubt"}
        </button>
      </div>

      {isLoading ? (
        <QueryLoading rows={3} />
      ) : isError ? (
        <QueryError
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : !data || data.length === 0 ? (
        <QueryEmpty
          icon={<MessageSquare className="h-6 w-6" />}
          title="No doubts asked yet"
          description="Post your first question above and your faculty will reply here."
        />
      ) : (
        <div className="space-y-4">
          {data.map((d) => (
            <div key={d.id} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#EFF4FF] px-3 py-1 text-xs font-bold text-[#155EEF]">
                  {d.status.toUpperCase()}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {d.courseName} · {d.chapterName}
                </span>
              </div>
              <p className="mt-3 text-sm font-bold text-slate-900">{d.question}</p>
              {d.teacherReply ? (
                <div className="mt-3 rounded-xl bg-blue-50 p-3.5 text-xs text-slate-700">
                  <strong className="text-[#155EEF]">{d.teacherName ?? "Faculty"}:</strong>{" "}
                  {d.teacherReply}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
