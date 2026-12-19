"use client";

import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { QueryEmpty, QueryError, QueryLoading } from "@/components/ui/QueryState";
import { webApi, webSession } from "@/lib/api";

interface FeesPayload {
  summary: { pendingAmount: number; paidAmount: number };
  invoices: Array<{
    id: string;
    title: string;
    amountInr: number;
    dueDateLabel: string;
    status: string;
    receiptNumber: string | null;
  }>;
}

export default function WebFeesPage() {
  const qc = useQueryClient();
  const userId = webSession.getUserId();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["web-fees", userId],
    queryFn: () => webApi<FeesPayload>("/api/v1/student/fees"),
  });

  const payMutation = useMutation({
    mutationFn: (id: string) =>
      webApi(`/api/v1/student/fees/${id}/pay`, {
        method: "POST",
        body: JSON.stringify({ paymentMethod: "UPI (Razorpay Test)" }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["web-fees", userId] }),
  });

  return (
    <PortalShell title="Fees & Receipts" subtitle="Invoices & demo payment history">
      {isLoading ? (
        <QueryLoading rows={3} />
      ) : isError ? (
        <QueryError
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : !data ? null : (
        <div className="space-y-6">
          {payMutation.isError && (
            <QueryError
              message={
                payMutation.error instanceof Error
                  ? payMutation.error.message
                  : "Payment failed."
              }
            />
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-xs text-slate-500">Pending Due</p>
              <p className="mt-1 text-2xl font-bold text-red-600">
                ₹{data.summary.pendingAmount.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-xs text-slate-500">Total Paid</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">
                ₹{data.summary.paidAmount.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {data.invoices.length === 0 ? (
            <QueryEmpty
              icon={<CreditCard className="h-6 w-6" />}
              title="No fee invoices yet"
              description="Your course invoices and payment receipts will appear here."
            />
          ) : (
            <div className="space-y-4">
              {data.invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="rounded-full bg-[#EFF4FF] px-3 py-1 text-xs font-bold text-[#155EEF]">
                      {inv.status.toUpperCase()}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-slate-900">{inv.title}</h3>
                    <p className="text-xs text-slate-500">{inv.dueDateLabel}</p>
                    {inv.receiptNumber ? (
                      <p className="mt-1 text-xs font-semibold text-emerald-600">
                        Receipt: {inv.receiptNumber}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-xl font-bold text-slate-900">
                      ₹{inv.amountInr.toLocaleString("en-IN")}
                    </p>
                    {inv.status === "pending" ? (
                      <button
                        type="button"
                        disabled={payMutation.isPending}
                        onClick={() => payMutation.mutate(inv.id)}
                        className="rounded-xl bg-[#155EEF] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {payMutation.isPending ? "Processing..." : "Pay (Test)"}
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PortalShell>
  );
}
