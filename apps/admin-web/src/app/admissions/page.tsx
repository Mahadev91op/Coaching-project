"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Plus,
  Printer,
  Receipt,
  Search,
  ShieldAlert,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

interface AdmissionRow {
  id: string;
  studentId: string | null;
  admissionNumber: string;
  uniqueStudentId: string;
  admissionMode: "online" | "offline";
  admissionSource: string;
  admissionDate: string;
  admissionStatus: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  fullName: string;
  fatherName: string | null;
  dateOfBirth: string | null;
  gender: string;
  mobileNumber: string;
  email: string | null;
  fullAddress: string | null;
  courseId: string | null;
  receiptNumber: string | null;
  createdAt: string;
}

interface AdmissionsPayload {
  summary: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    onlineCount: number;
    offlineCount: number;
  };
  admissions: AdmissionRow[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
}

const STATUS_STYLES: Record<string, string> = {
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function AdminAdmissionsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [modeFilter, setModeFilter] = useState<string>("all");
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals
  const [quickOpen, setQuickOpen] = useState(false);
  const [fullOpen, setFullOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<AdmissionRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [receiptTarget, setReceiptTarget] = useState<AdmissionRow | null>(null);

  // Quick registration fields
  const [qName, setQName] = useState("");
  const [qMobile, setQMobile] = useState("");
  const [qEmail, setQEmail] = useState("");
  const [qGender, setQGender] = useState<"male" | "female" | "other" | "unspecified">("male");
  const [qCourseId, setQCourseId] = useState("");

  // Clean, simple New Admission Form fields
  const [admissionMode, setAdmissionMode] = useState<"online" | "offline">("online");
  const [fullName, setFullName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "other" | "unspecified">("male");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [courseId, setCourseId] = useState("");
  const [autoApprove, setAutoApprove] = useState(false);

  const { data: overview } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const { data, isFetching } = useQuery({
    queryKey: ["admin-admissions", page, search, statusFilter, modeFilter],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
        search: search.trim(),
        status: statusFilter,
        mode: modeFilter,
      });
      return adminApi<AdmissionsPayload>(`/api/v1/admin/admissions?${params.toString()}`);
    },
  });

  const courseTitleMap = useMemo(
    () => new Map((overview?.courses ?? []).map((c) => [c.id, c.title])),
    [overview?.courses],
  );

  const refreshAll = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-admissions"] }),
      qc.invalidateQueries({ queryKey: ["admin-overview"] }),
      qc.invalidateQueries({ queryKey: ["admin-students-dashboard"] }),
    ]);
  };

  const quickRegisterMut = useMutation({
    mutationFn: () =>
      adminApi<AdmissionRow & { emailSent?: boolean }>("/api/v1/admin/admissions", {
        method: "POST",
        body: JSON.stringify({
          fullName: qName.trim(),
          mobileNumber: qMobile.trim(),
          email: qEmail.trim(),
          gender: qGender,
          courseId: qCourseId || undefined,
          admissionMode: "offline",
          admissionSource: "Quick Registration",
          admissionStatus: "approved",
        }),
      }),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setQuickOpen(false);
      setQName("");
      setQMobile("");
      setQEmail("");
      setNotice(
        `Quick Registration done! Admission No: ${res.admissionNumber} · Student ID: ${res.uniqueStudentId}`,
      );
      setReceiptTarget(res);
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Quick registration failed."),
  });

  const fullAdmissionMut = useMutation({
    mutationFn: () =>
      adminApi<AdmissionRow & { emailSent?: boolean }>("/api/v1/admin/admissions", {
        method: "POST",
        body: JSON.stringify({
          admissionMode,
          admissionSource:
            admissionMode === "online" ? "Online Admission Form" : "Offline Admission Entry",
          admissionDate: new Date().toISOString().slice(0, 10),
          admissionStatus: autoApprove ? "approved" : "pending",
          fullName: fullName.trim(),
          fatherName: guardianName.trim() || undefined,
          dateOfBirth: dateOfBirth || undefined,
          gender,
          mobileNumber: mobileNumber.trim(),
          email: email.trim(),
          fullAddress: fullAddress.trim() || undefined,
          courseId: courseId || undefined,
        }),
      }),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setFullOpen(false);
      setFullName("");
      setGuardianName("");
      setDateOfBirth("");
      setMobileNumber("");
      setEmail("");
      setFullAddress("");
      setNotice(
        `Admission ${res.admissionNumber} saved (${res.uniqueStudentId})${res.emailSent ? " & confirmation email sent!" : "!"}`,
      );
      setReceiptTarget(res);
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Admission failed."),
  });

  const approveMut = useMutation({
    mutationFn: (id: string) =>
      adminApi<AdmissionRow & { emailSent?: boolean }>(`/api/v1/admin/admissions/${id}/approve`, {
        method: "POST",
      }),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setNotice(
        `Admission ${res.admissionNumber} APPROVED!${res.emailSent ? " Approval email sent." : ""}`,
      );
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Approval failed."),
  });

  const rejectMut = useMutation({
    mutationFn: () =>
      adminApi<AdmissionRow & { emailSent?: boolean }>(
        `/api/v1/admin/admissions/${rejectTarget!.id}/reject`,
        {
          method: "POST",
          body: JSON.stringify({ reason: rejectReason.trim() || undefined }),
        },
      ),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setRejectTarget(null);
      setRejectReason("");
      setNotice(
        `Admission ${res.admissionNumber} rejected.${res.emailSent ? " Notification email sent." : ""}`,
      );
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Rejection failed."),
  });

  const filtered = data?.admissions ?? [];
  const pagination = data?.pagination ?? {
    page: 1,
    limit: 25,
    total: filtered.length,
    totalPages: 1,
  };

  const summary = data?.summary ?? {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    onlineCount: 0,
    offlineCount: 0,
  };

  return (
    <AdminShell
      title="Student Registration & Admission"
      subtitle="Simple Online/Offline admission forms, auto ID/Admission No, Approval & Printable Receipt"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {notice ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            ) : null}
            {errorMsg ? (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Zap className="h-4 w-4 text-amber-500" />
              Quick Student Registration
            </button>
            <button
              type="button"
              onClick={() => {
                setAdmissionMode("online");
                setFullOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
            >
              <UserPlus className="h-4 w-4" />
              New Admission Form
            </button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: "Total Admissions", value: summary.total, icon: Users, filter: "all" },
            { label: "Pending Approval", value: summary.pending, icon: Clock, filter: "pending" },
            { label: "Approved", value: summary.approved, icon: UserCheck, filter: "approved" },
            { label: "Rejected", value: summary.rejected, icon: XCircle, filter: "rejected" },
            {
              label: "Online / Offline",
              value: `${summary.onlineCount} / ${summary.offlineCount}`,
              icon: Globe,
              filter: "all",
            },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <button
                key={k.label}
                type="button"
                onClick={() => setStatusFilter(k.filter)}
                className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-[#2563EB]"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4.5 w-4.5 text-[#2563EB]" />
                  <span className="text-lg font-bold text-slate-900">{k.value}</span>
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-500">{k.label}</p>
              </button>
            );
          })}
        </section>

        {/* Search & Filters + Admissions Table */}
        <section className="rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div className="relative min-w-[230px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by Admission No, Student ID, Name, Phone, Email..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
              <select
                value={modeFilter}
                onChange={(e) => {
                  setModeFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
              >
                <option value="all">Online + Offline</option>
                <option value="online">Online Form</option>
                <option value="offline">Offline Entry</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student & IDs</th>
                  <th className="px-4 py-3">Guardian & Contact</th>
                  <th className="px-4 py-3">Course & Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                      {isFetching
                        ? "Loading admissions from Neon PostgreSQL..."
                        : "No admissions yet. Click 'New Admission Form' or 'Quick Student Registration' above."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">{a.fullName}</p>
                        <p className="text-[11px] font-semibold text-[#2563EB]">
                          {a.admissionNumber} · {a.uniqueStudentId}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {a.admissionMode.toUpperCase()} · {a.gender}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-semibold text-slate-700">
                          Guardian: {a.fatherName || "—"}
                        </p>
                        <p className="mt-0.5 text-slate-500">{a.mobileNumber}</p>
                        {a.email ? <p className="text-slate-400">{a.email}</p> : null}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-semibold text-slate-700">
                          {(a.courseId ? courseTitleMap.get(a.courseId) : null) ?? "No Course Assigned"}
                        </p>
                        <p className="text-slate-500">{a.admissionDate}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                            STATUS_STYLES[a.admissionStatus] ?? STATUS_STYLES.pending
                          }`}
                        >
                          {a.admissionStatus}
                        </span>
                        {a.rejectionReason ? (
                          <p className="mt-1 max-w-[160px] truncate text-[11px] text-rose-600">
                            {a.rejectionReason}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {a.admissionStatus !== "approved" ? (
                            <button
                              type="button"
                              disabled={approveMut.isPending}
                              onClick={() => approveMut.mutate(a.id)}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                          ) : null}
                          {a.admissionStatus !== "rejected" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(a);
                                setRejectReason("");
                              }}
                              className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
                            >
                              Reject
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setReceiptTarget(a)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-[#2563EB]"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            Receipt
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs">
            <span className="text-slate-500">
              {isFetching
                ? "Syncing page..."
                : `Showing ${filtered.length} of ${pagination.total} admissions (Page ${pagination.page} of ${pagination.totalPages})`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Quick Student Registration Modal */}
      {quickOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Zap className="h-4.5 w-4.5 text-amber-500" />
                Quick Student Registration
              </h3>
              <button type="button" onClick={() => setQuickOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Full Name *
                </label>
                <input
                  value={qName}
                  onChange={(e) => setQName(e.target.value)}
                  placeholder="Enter student full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Phone Number *
                </label>
                <input
                  value={qMobile}
                  onChange={(e) => setQMobile(e.target.value)}
                  placeholder="Enter 10-digit phone number"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Email ID (Optional)
                </label>
                <input
                  value={qEmail}
                  onChange={(e) => setQEmail(e.target.value)}
                  placeholder="student@email.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Gender</label>
                  <select
                    value={qGender}
                    onChange={(e) =>
                      setQGender(e.target.value as "male" | "female" | "other" | "unspecified")
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Assign Course (Optional)
                  </label>
                  <select
                    value={qCourseId}
                    onChange={(e) => setQCourseId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    <option value="">No Course Yet</option>
                    {(overview?.courses ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!qName.trim() || qMobile.trim().length < 6 || quickRegisterMut.isPending}
                onClick={() => quickRegisterMut.mutate()}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {quickRegisterMut.isPending ? "Registering..." : "Register Student"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Clean, Simple New Admission Form Modal */}
      {fullOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  New Admission Form ({admissionMode === "online" ? "Online" : "Offline"})
                </h3>
                <p className="text-xs text-slate-500">
                  Admission Number & Unique Student ID auto-generate honge.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdmissionMode("online")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    admissionMode === "online"
                      ? "bg-[#2563EB] text-white"
                      : "border border-slate-200 text-slate-600"
                  }`}
                >
                  Online Form
                </button>
                <button
                  type="button"
                  onClick={() => setAdmissionMode("offline")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    admissionMode === "offline"
                      ? "bg-[#2563EB] text-white"
                      : "border border-slate-200 text-slate-600"
                  }`}
                >
                  Offline Entry
                </button>
                <button type="button" onClick={() => setFullOpen(false)} className="ml-2 text-slate-400">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Full Name *
                </label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter student full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Guardian Name
                </label>
                <input
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="Enter parent / guardian name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Gender</label>
                <select
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as "male" | "female" | "other" | "unspecified")
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="unspecified">Unspecified</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Phone Number *
                </label>
                <input
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="Enter phone number"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Email ID
                </label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@email.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Assign Course (Optional)
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <option value="">No Course Assigned</option>
                  {(overview?.courses ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Address</label>
                <textarea
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  rows={2}
                  placeholder="Enter full residential address"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"
                />
              </div>
            </div>

            <label className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
              />
              Approve admission immediately & activate student account
            </label>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setFullOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  !fullName.trim() || mobileNumber.trim().length < 6 || fullAdmissionMut.isPending
                }
                onClick={() => fullAdmissionMut.mutate()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {fullAdmissionMut.isPending ? "Submitting..." : "Submit Admission"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Rejection Reason Modal */}
      {rejectTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Reject Admission — {rejectTarget.admissionNumber}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Applicant: {rejectTarget.fullName}. Rejection email will be sent if email is present.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter reason for rejection..."
              rows={3}
              className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={rejectMut.isPending}
                onClick={() => rejectMut.mutate()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
              >
                {rejectMut.isPending ? "Rejecting..." : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Printable Admission Receipt Modal */}
      {receiptTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  {overview?.tenant.name ?? "DevSamp Coaching Institute"}
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">Admission Receipt</h3>
                <p className="text-xs text-slate-500">
                  Receipt No: {receiptTarget.receiptNumber ?? `RCPT-${receiptTarget.admissionNumber}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Admission Number</p>
                <p className="font-bold text-slate-900">{receiptTarget.admissionNumber}</p>
              </div>
              <div>
                <p className="text-slate-500">Unique Student ID</p>
                <p className="font-bold text-[#2563EB]">{receiptTarget.uniqueStudentId}</p>
              </div>
              <div>
                <p className="text-slate-500">Student Name</p>
                <p className="font-bold text-slate-900">{receiptTarget.fullName}</p>
              </div>
              <div>
                <p className="text-slate-500">Guardian Name</p>
                <p className="font-semibold text-slate-700">{receiptTarget.fatherName || "—"}</p>
              </div>
              <div>
                <p className="text-slate-500">Phone Number</p>
                <p className="font-semibold text-slate-700">{receiptTarget.mobileNumber}</p>
              </div>
              <div>
                <p className="text-slate-500">Course</p>
                <p className="font-semibold text-slate-700">
                  {(receiptTarget.courseId ? courseTitleMap.get(receiptTarget.courseId) : null) ??
                    "General Admission"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Admission Date</p>
                <p className="font-semibold text-slate-700">{receiptTarget.admissionDate}</p>
              </div>
              <div>
                <p className="text-slate-500">Status</p>
                <p className="font-bold uppercase text-emerald-600">
                  {receiptTarget.admissionStatus}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
              >
                <Printer className="h-4 w-4" />
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
