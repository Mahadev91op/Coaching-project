"use client";

import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { QueryEmpty, QueryError, QueryLoading } from "@/components/ui/QueryState";
import { webApi, webSession } from "@/lib/api";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: string;
  timeLabel: string;
  isRead: boolean;
}

export default function WebNotificationsPage() {
  const qc = useQueryClient();
  const userId = webSession.getUserId();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["web-notifications", userId],
    queryFn: () => webApi<NotificationItem[]>("/api/v1/student/notifications"),
  });

  const readAllMutation = useMutation({
    mutationFn: () => webApi("/api/v1/student/notifications/read-all", { method: "POST" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["web-notifications", userId] }),
  });

  return (
    <PortalShell title="Notifications" subtitle="Announcements & reminders">
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          disabled={readAllMutation.isPending || !data || data.length === 0}
          onClick={() => readAllMutation.mutate()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-[#EFF4FF] px-3.5 py-2 text-xs font-bold text-[#155EEF] disabled:opacity-50"
        >
          <CheckCheck className="h-4 w-4" />
          {readAllMutation.isPending ? "Marking..." : "Mark all read"}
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
          icon={<Bell className="h-6 w-6" />}
          title="All caught up"
          description="You have no notifications right now."
        />
      ) : (
        <div className="space-y-3">
          {data.map((n) => (
            <div
              key={n.id}
              className={`flex items-start gap-4 rounded-2xl border p-5 ${
                n.isRead ? "border-slate-200 bg-white" : "border-blue-200 bg-[#F9FBFF]"
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF4FF] text-[#155EEF]">
                <Bell className="h-4 w-4" />
              </span>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                  <span className="text-xs text-slate-400">{n.timeLabel}</span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.body}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
