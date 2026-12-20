"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock, CreditCard, KeyRound, MessageSquare, Users } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

export default function AdminOverviewPage() {
  const router = useRouter();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  return (
    <AdminShell
      title="Overview & Login Activity"
      subtitle="Live institute metrics, student logins, and fee collections from Neon PostgreSQL"
    >
      {/* Live KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/students"
          className="rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#2563EB]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Students</span>
            <Users className="h-4 w-4 text-[#2563EB]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading ? "—" : (data?.kpis.studentsCount ?? 0)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#2563EB]">
            Manage accounts &amp; passwords →
          </p>
        </Link>

        <Link
          href="/payments"
          className="rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#2563EB]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Collected Payments</span>
            <CreditCard className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            ₹{(data?.kpis.totalRevenueInr ?? 0).toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-amber-600">
            ₹{(data?.kpis.pendingFeesInr ?? 0).toLocaleString("en-IN")} pending dues
          </p>
        </Link>

        <Link
          href="/courses"
          className="rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#2563EB]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Courses &amp; Enrollments</span>
            <KeyRound className="h-4 w-4 text-[#2563EB]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {data?.kpis.coursesCount ?? 0} Courses
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {data?.kpis.enrollmentsCount ?? 0} active enrollments
          </p>
        </Link>

        <Link
          href="/support"
          className="rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#2563EB]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Open Doubts &amp; Tickets</span>
            <MessageSquare className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {(data?.kpis.openDoubtsCount ?? 0) + (data?.kpis.openTicketsCount ?? 0)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#2563EB]">Reply to students →</p>
        </Link>
      </div>

      {/* Who Logged In & When */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4.5 w-4.5 text-[#2563EB]" />
            <h2 className="text-sm font-bold text-slate-900">
              Recent Student Logins (Who &amp; When)
            </h2>
          </div>
          <Link
            href="/students"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            All Students <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Contact Used</th>
                <th className="px-6 py-3">Method</th>
                <th className="px-6 py-3 text-right">Login Time (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(data?.loginLogs ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-xs text-slate-500">
                    No logins recorded yet — new logins from Mobile or Web appear here live.
                  </td>
                </tr>
              ) : (
                (data?.loginLogs ?? []).slice(0, 15).map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => router.push("/students")}
                    className="cursor-pointer transition-colors hover:bg-gray-50"
                  >
                    <td className="px-6 py-3 font-semibold text-slate-900">{log.fullName}</td>
                    <td className="px-6 py-3 text-slate-600">{log.contact}</td>
                    <td className="px-6 py-3">
                      <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                        {log.method}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right text-xs text-slate-500">
                      {new Date(log.loggedInAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Payments */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">Recent Fee Invoices &amp; Payments</h2>
          <Link
            href="/payments"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            Manage Payments <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-3">Invoice</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Receipt / Due</th>
                <th className="px-6 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(data?.feeInvoices ?? []).slice(0, 6).map((inv) => (
                <tr
                  key={inv.id}
                  onClick={() => router.push("/payments")}
                  className="cursor-pointer transition-colors hover:bg-gray-50"
                >
                  <td className="px-6 py-3 font-semibold text-slate-900">{inv.title}</td>
                  <td className="px-6 py-3 font-bold text-slate-900">
                    ₹{inv.amountInr.toLocaleString("en-IN")}
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-500">
                    {inv.receiptNumber ?? inv.dueDateLabel}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        inv.status === "paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {inv.status}
                    </span>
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
