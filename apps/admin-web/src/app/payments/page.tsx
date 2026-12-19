"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CreditCard, Plus } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

export default function AdminPaymentsPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [studentId, setStudentId] = useState("");
  const [title, setTitle] = useState("Monthly Batch Fee");
  const [amountInr, setAmountInr] = useState("4999");
  const [dueDateLabel, setDueDateLabel] = useState("Due 30 Dec");
  const [status, setStatus] = useState<"paid" | "pending">("paid");

  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const createInvoice = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/payments", {
        method: "POST",
        body: JSON.stringify({
          studentId: studentId || data?.students[0]?.id,
          title: title.trim(),
          amountInr: Number(amountInr) || 1000,
          dueDateLabel: dueDateLabel.trim(),
          status,
        }),
      }),
    onSuccess: () => {
      setNotice("Fee invoice recorded in Neon PostgreSQL!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: "paid" | "pending" | "refunded" }) =>
      adminApi(`/api/v1/admin/payments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      }),
    onSuccess: () => {
      setNotice("Payment status updated!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const studentNameMap = new Map((data?.students ?? []).map((s) => [s.id, s.fullName]));

  return (
    <AdminShell
      title="Payments & Fee Management"
      subtitle="Track every rupee collected, pending dues, create fee invoices, and issue receipts or refunds"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Total Collected</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            ₹{(data?.kpis.totalRevenueInr ?? 0).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Pending Dues</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">
            ₹{(data?.kpis.pendingFeesInr ?? 0).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Total Invoices</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {data?.feeInvoices.length ?? 0}
          </p>
        </div>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Create Invoice / Collect Fee */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          createInvoice.mutate();
        }}
        className="rounded-2xl border border-[#E2E8F0] bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <CreditCard className="h-4.5 w-4.5 text-[#2563EB]" />
          <h2 className="text-sm font-bold text-slate-900">Record Fee Payment / New Invoice</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={studentId || data?.students[0]?.id || ""}
            onChange={(e) => setStudentId(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm outline-none"
          >
            {(data?.students ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Fee title"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            type="number"
            value={amountInr}
            onChange={(e) => setAmountInr(e.target.value)}
            placeholder="Amount INR"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "paid" | "pending")}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm outline-none"
          >
            <option value="paid">Mark Paid (Receipt)</option>
            <option value="pending">Pending Due</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Save Invoice
          </button>
        </div>
      </form>

      {/* Invoices Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Invoice</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Receipt / Due</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(data?.feeInvoices ?? []).map((inv) => (
                <tr key={inv.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-6 py-3 font-semibold text-slate-900">
                    {studentNameMap.get(inv.studentId) ?? "Student"}
                  </td>
                  <td className="px-6 py-3 text-slate-700">{inv.title}</td>
                  <td className="px-6 py-3 font-bold text-slate-900">
                    ₹{inv.amountInr.toLocaleString("en-IN")}
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-500">
                    {inv.receiptNumber ?? inv.dueDateLabel}
                  </td>
                  <td className="px-6 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        inv.status === "paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : inv.status === "refunded"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right">
                    <div className="inline-flex gap-2">
                      {inv.status !== "paid" ? (
                        <button
                          type="button"
                          onClick={() => updateStatus.mutate({ id: inv.id, nextStatus: "paid" })}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateStatus.mutate({ id: inv.id, nextStatus: "refunded" })
                          }
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
                        >
                          Refund
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
