"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { QueryEmpty, QueryError, QueryLoading } from "@/components/ui/QueryState";
import { webApi, webSession } from "@/lib/api";

interface AttendancePayload {
  summary: { percent: number; total: number; present: number; late: number; absent: number };
  records: Array<{ id: string; dateLabel: string; subjectName: string; status: string }>;
}

export default function WebAttendancePage() {
  const courseId = webSession.getCourseId();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["web-attendance", courseId],
    queryFn: () => webApi<AttendancePayload>("/api/v1/student/attendance"),
  });

  return (
    <PortalShell title="Attendance" subtitle="Session logs & overall percentage">
      {isLoading ? (
        <QueryLoading rows={3} />
      ) : isError ? (
        <QueryError
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : !data ? null : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Overall</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{data.summary.percent}%</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Present</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">{data.summary.present}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Late</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">{data.summary.late}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Absent</p>
              <p className="mt-1 text-2xl font-bold text-red-600">{data.summary.absent}</p>
            </div>
          </div>

          {data.records.length === 0 ? (
            <QueryEmpty
              icon={<Calendar className="h-6 w-6" />}
              title="No attendance logs yet"
              description="Your session attendance records will appear here once classes begin."
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {data.records.map((r) => (
                <div key={r.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{r.subjectName}</p>
                    <p className="text-xs text-slate-500">{r.dateLabel}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase text-slate-700">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PortalShell>
  );
}
