"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Radio } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { QueryEmpty, QueryError, QueryLoading } from "@/components/ui/QueryState";
import { webApi, webSession } from "@/lib/api";

interface LiveItem {
  id: string;
  title: string;
  topic: string;
  instructorName: string;
  scheduledLabel: string;
  startsInLabel: string;
  roomLabel: string;
  status: string;
  streamUrl: string | null;
}

export default function WebLivePage() {
  const courseId = webSession.getCourseId();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["web-live", courseId],
    queryFn: () => webApi<LiveItem[]>("/api/v1/student/live-classes"),
  });

  return (
    <PortalShell title="Live Classes" subtitle="YouTube Live & recorded sessions">
      {isLoading ? (
        <QueryLoading rows={2} />
      ) : isError ? (
        <QueryError
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : !data || data.length === 0 ? (
        <QueryEmpty
          icon={<Radio className="h-6 w-6" />}
          title="No live classes scheduled"
          description="Upcoming live sessions and recordings for this course will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
                  <Radio className="h-3.5 w-3.5" />
                  {item.startsInLabel}
                </span>
                <span className="text-xs text-slate-500">{item.scheduledLabel}</span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-600">
                {item.instructorName} · {item.topic}
              </p>
              <p className="mt-1 text-xs text-slate-400">{item.roomLabel}</p>
              {item.streamUrl ? (
                <a
                  href={item.streamUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#004EEB]"
                >
                  <span>
                    {item.status === "recorded" ? "Watch Recording" : "Join Live Class"}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
