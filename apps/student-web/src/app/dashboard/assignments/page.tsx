"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { QueryEmpty, QueryError, QueryLoading } from "@/components/ui/QueryState";
import { webApi, webSession } from "@/lib/api";

interface AssignmentItem {
  id: string;
  title: string;
  instructions: string;
  dueDateLabel: string;
  status: string;
  teacherFeedback: string | null;
  score: number | null;
  maxScore: number;
}

export default function WebAssignmentsPage() {
  const qc = useQueryClient();
  const courseId = webSession.getCourseId();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["web-assignments", courseId],
    queryFn: () => webApi<AssignmentItem[]>("/api/v1/student/assignments"),
  });

  const submitMutation = useMutation({
    mutationFn: ({ id, submissionText }: { id: string; submissionText: string }) =>
      webApi(`/api/v1/student/assignments/${id}/submit`, {
        method: "POST",
        body: JSON.stringify({ submissionText }),
      }),
    onSuccess: () => {
      setActiveId(null);
      setText("");
      void qc.invalidateQueries({ queryKey: ["web-assignments", courseId] });
    },
  });

  return (
    <PortalShell title="Assignments" subtitle="Submissions & faculty feedback">
      {isLoading ? (
        <QueryLoading rows={3} />
      ) : isError ? (
        <QueryError
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : !data || data.length === 0 ? (
        <QueryEmpty
          icon={<ClipboardCheck className="h-6 w-6" />}
          title="No assignments yet"
          description="Assignments posted by your faculty for this course will appear here."
        />
      ) : (
        <div className="space-y-4">
          {submitMutation.isError && (
            <QueryError
              message={
                submitMutation.error instanceof Error
                  ? submitMutation.error.message
                  : "Failed to submit assignment."
              }
            />
          )}
          {data.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#EFF4FF] px-3 py-1 text-xs font-bold text-[#155EEF]">
                  {item.status.toUpperCase()}
                </span>
                <span className="text-xs text-slate-500">{item.dueDateLabel}</span>
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{item.instructions}</p>

              {item.teacherFeedback ? (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                  <strong>
                    Feedback ({item.score}/{item.maxScore}):
                  </strong>{" "}
                  {item.teacherFeedback}
                </div>
              ) : null}

              {item.status === "pending" && activeId !== item.id ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(item.id);
                    setText("");
                  }}
                  className="mt-4 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1049C6]"
                >
                  Submit Solution
                </button>
              ) : null}

              {activeId === item.id ? (
                <div className="mt-4 space-y-2">
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Paste your solution summary or link..."
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#155EEF]"
                    rows={3}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={text.trim().length < 2 || submitMutation.isPending}
                      onClick={() =>
                        submitMutation.mutate({ id: item.id, submissionText: text.trim() })
                      }
                      className="rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {submitMutation.isPending ? "Submitting..." : "Confirm Submission"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(null);
                        setText("");
                      }}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
