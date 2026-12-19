"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, CheckCircle2, Download, Search } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";
import type { AdminModuleDef } from "@/lib/admin-modules";

export function ModuleWorkspace({ mod }: { mod: AdminModuleDef }) {
  const router = useRouter();
  const [activeFeature, setActiveFeature] = useState(mod.features[0] ?? mod.title);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const targetHref =
    mod.dataKey === "students" || mod.dataKey === "loginLogs"
      ? "/students"
      : mod.dataKey === "courses"
        ? "/courses"
        : mod.dataKey === "feeInvoices"
          ? "/payments"
          : mod.dataKey === "supportTickets"
            ? "/support"
            : mod.dataKey === "reviews"
              ? "/notifications"
              : "/academics";

  const { data, isLoading } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const rows = useMemo(() => {
    if (!data) return [];
    let list: Array<{ col1: string; col2: string; col3: string; status: string }> = [];

    switch (mod.dataKey) {
      case "students":
        list = data.students.map((s) => ({
          col1: s.fullName,
          col2: s.batchName ?? "CS Foundation",
          col3: s.phone ?? s.email,
          status: s.status,
        }));
        break;
      case "courses":
        list = data.courses.map((c) => ({
          col1: c.title,
          col2: c.instructorName,
          col3: `₹${c.priceInr.toLocaleString("en-IN")} · ${c.totalLessons} lessons`,
          status: `${c.rating} ★`,
        }));
        break;
      case "feeInvoices":
        list = data.feeInvoices.map((f) => ({
          col1: f.title,
          col2: `₹${f.amountInr.toLocaleString("en-IN")}`,
          col3: f.receiptNumber ?? f.dueDateLabel,
          status: f.status,
        }));
        break;
      case "loginLogs":
        list = data.loginLogs.map((l) => ({
          col1: l.fullName,
          col2: l.contact,
          col3: new Date(l.loggedInAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
          status: l.method,
        }));
        break;
      case "reviews":
        list = data.reviews.map((r) => ({
          col1: r.reviewerName,
          col2: r.courseTitle,
          col3: r.comment,
          status: `${r.rating} ★`,
        }));
        break;
      case "materials":
        list = data.materials.map((m) => ({
          col1: m.title,
          col2: m.subjectName,
          col3: m.fileSizeLabel,
          status: "Published",
        }));
        break;
      case "supportTickets":
        list = data.supportTickets.map((t) => ({
          col1: t.subject,
          col2: t.message,
          col3: t.reply ?? "Awaiting reply",
          status: t.status,
        }));
        break;
      default:
        list = data.enrollments.map((e) => ({
          col1: `Enrollment ${e.id.slice(0, 8)}`,
          col2: e.courseId.slice(0, 8),
          col3: e.studentId.slice(0, 8),
          status: e.status,
        }));
    }

    const q = search.trim().toLowerCase();
    return q
      ? list.filter(
          (r) =>
            r.col1.toLowerCase().includes(q) ||
            r.col2.toLowerCase().includes(q) ||
            r.col3.toLowerCase().includes(q),
        )
      : list;
  }, [data, mod.dataKey, search]);

  const handleExport = () => {
    const csv = [
      "Item,Category,Details,Status",
      ...rows.map((r) => `"${r.col1}","${r.col2}","${r.col3}","${r.status}"`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${mod.slug}-${activeFeature.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${activeFeature} report to CSV.`);
  };

  return (
    <AdminShell
      title={mod.title}
      subtitle={`${mod.group} · Live Neon PostgreSQL management`}
    >
      {/* Interactive Feature Tabs */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
        <div className="mb-2.5 flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Module Capabilities
          </p>
          <Link
            href={targetHref}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            Open Full Editor <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {mod.features.map((feat) => (
            <button
              key={feat}
              type="button"
              onClick={() => {
                setActiveFeature(feat);
                setNotice(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeFeature === feat
                  ? "bg-[#2563EB] text-white"
                  : "border border-[#E5E7EB] bg-gray-50 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              {feat}
            </button>
          ))}
        </div>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Live Data Card */}
      <div className="overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-6 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{activeFeature}</h2>
            <p className="text-xs text-slate-500">
              Live records from Neon PostgreSQL ({data?.tenant.name ?? "Institute"})
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter records..."
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-8 pr-3 text-xs outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-10 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No records found for {activeFeature}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-6 py-3">Record</th>
                  <th className="px-6 py-3">Group</th>
                  <th className="px-6 py-3">Details</th>
                  <th className="px-6 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {rows.map((r, i) => (
                  <tr
                    key={`${r.col1}-${i}`}
                    onClick={() => router.push(targetHref)}
                    className="cursor-pointer transition-colors hover:bg-gray-50"
                  >
                    <td className="px-6 py-3 font-semibold text-gray-900">{r.col1}</td>
                    <td className="px-6 py-3 text-gray-700">{r.col2}</td>
                    <td className="px-6 py-3 text-xs text-gray-500">{r.col3}</td>
                    <td className="px-6 py-3 text-right">
                      <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
