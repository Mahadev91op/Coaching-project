"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ClipboardCheck, Clock } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { QueryEmpty, QueryError, QueryLoading } from "@/components/ui/QueryState";
import { webApi, webSession } from "@/lib/api";

interface TestItem {
  id: string;
  title: string;
  subjectName: string;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  status: string;
  bestScore: number | null;
  accuracyPercent: number | null;
}

interface TestDetail {
  test: TestItem;
  questions: Array<{
    id: string;
    questionText: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
  }>;
}

export default function WebTestsPage() {
  const qc = useQueryClient();
  const courseId = webSession.getCourseId();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, "A" | "B" | "C" | "D">>({});
  const [result, setResult] = useState<{
    score: number;
    totalMarks: number;
    accuracyPercent: number;
  } | null>(null);

  const {
    data: tests,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["web-tests", courseId],
    queryFn: () => webApi<TestItem[]>("/api/v1/student/tests"),
  });

  const {
    data: detail,
    isLoading: isDetailLoading,
    isError: isDetailError,
    error: detailError,
    refetch: refetchDetail,
  } = useQuery({
    queryKey: ["web-test-detail", activeId],
    queryFn: () => webApi<TestDetail>(`/api/v1/student/tests/${activeId}`),
    enabled: Boolean(activeId),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      webApi<{ score: number; totalMarks: number; accuracyPercent: number }>(
        `/api/v1/student/tests/${activeId}/submit`,
        { method: "POST", body: JSON.stringify({ answers }) },
      ),
    onSuccess: (res) => {
      setResult(res);
      void qc.invalidateQueries({ queryKey: ["web-tests", courseId] });
    },
  });

  return (
    <PortalShell title="Tests & Exams" subtitle="Interactive assessments & instant scoring">
      {activeId ? (
        isDetailLoading ? (
          <QueryLoading rows={3} />
        ) : isDetailError ? (
          <div className="space-y-4">
            <QueryError
              message={detailError instanceof Error ? detailError.message : undefined}
              onRetry={() => void refetchDetail()}
            />
            <button
              type="button"
              onClick={() => setActiveId(null)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              Back to Tests
            </button>
          </div>
        ) : detail ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{detail.test.title}</h2>
                <p className="text-xs text-slate-500">
                  {detail.test.durationMinutes} mins · {detail.test.totalMarks} marks
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveId(null);
                  setResult(null);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
              >
                Back to Tests
              </button>
            </div>

            {result ? (
              <div className="rounded-2xl bg-[#155EEF] p-8 text-center text-white">
                <CheckCircle2 className="mx-auto h-10 w-10" />
                <p className="mt-2 text-3xl font-bold">
                  {result.score} / {result.totalMarks}
                </p>
                <p className="text-sm text-blue-100">{result.accuracyPercent}% Accuracy</p>
              </div>
            ) : (
              <div className="space-y-4">
                {detail.questions.map((q, idx) => (
                  <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-6">
                    <p className="text-xs font-bold text-[#155EEF]">Question {idx + 1}</p>
                    <p className="mt-1 font-semibold text-slate-900">{q.questionText}</p>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(["A", "B", "C", "D"] as const).map((k) => {
                        const text = q[`option${k}`];
                        const selected = answers[q.id] === k;
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: k }))}
                            className={`rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                              selected
                                ? "border-[#155EEF] bg-[#EFF4FF] font-semibold text-[#155EEF]"
                                : "border-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            {k}. {text}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {submitMutation.isError && (
                  <QueryError
                    message={
                      submitMutation.error instanceof Error
                        ? submitMutation.error.message
                        : "Failed to submit test."
                    }
                  />
                )}
                <button
                  type="button"
                  disabled={submitMutation.isPending}
                  onClick={() => submitMutation.mutate()}
                  className="rounded-xl bg-[#155EEF] px-6 py-3 text-sm font-bold text-white hover:bg-[#004EEB] disabled:opacity-50"
                >
                  {submitMutation.isPending ? "Submitting..." : "Submit Test"}
                </button>
              </div>
            )}
          </div>
        ) : null
      ) : isLoading ? (
        <QueryLoading rows={3} />
      ) : isError ? (
        <QueryError
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : !tests || tests.length === 0 ? (
        <QueryEmpty
          icon={<ClipboardCheck className="h-6 w-6" />}
          title="No tests scheduled yet"
          description="Practice tests and mock exams for this course will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {tests.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <span className="rounded-full bg-[#EFF4FF] px-2.5 py-1 text-[11px] font-bold text-[#155EEF]">
                {t.status.toUpperCase()}
              </span>
              <h3 className="mt-3 text-base font-bold text-slate-900">{t.title}</h3>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" /> {t.durationMinutes}m · {t.totalMarks} marks
              </p>
              {t.bestScore !== null ? (
                <p className="mt-3 text-sm font-bold text-emerald-600">
                  Score: {t.bestScore}/{t.totalMarks} ({t.accuracyPercent}%)
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setResult(null);
                  setActiveId(t.id);
                }}
                className="mt-4 w-full rounded-xl bg-[#155EEF] py-2.5 text-xs font-bold text-white hover:bg-[#004EEB]"
              >
                {t.status === "completed" ? "Retake Test" : "Start Test"}
              </button>
            </div>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
