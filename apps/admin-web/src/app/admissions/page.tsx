"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe,
  IndianRupee,
  Plus,
  Printer,
  Receipt,
  Search,
  ShieldAlert,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi } from "@/lib/api";

interface AdmissionRow {
  id: string;
  studentId: string | null;
  admissionNumber: string;
  uniqueStudentId: string;
  admissionMode: "online" | "offline";
  admissionSource: string;
  admissionDate: string;
  fullName: string;
  mobileNumber: string;
  email: string | null;
  courseId: string | null;
  registrationFeeInr: number;
  feePaymentStatus: string;
  paymentMethod: string;
  receiptNumber: string | null;
  createdAt: string;
}

interface AdmissionsPayload {
  summary: {
    total: number;
    onlineCount: number;
    offlineCount: number;
    totalFeeCollectedInr: number;
  };
  courses: Array<{ id: string; title: string; priceInr: number }>;
  admissions: AdmissionRow[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

interface StudentSearchHit {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  rollNumber: string | null;
}

export default function AdminAdmissionsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<string>("all");
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New Admission Form Modal (Registered Student + Course + Payment Type)
  const [formOpen, setFormOpen] = useState(false);
  const [studentQuery, setStudentQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<StudentSearchHit | null>(null);
  const [courseId, setCourseId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Online (Auto-Enroll)");
  const [receiptTarget, setReceiptTarget] = useState<AdmissionRow | null>(null);

  const { data, isFetching } = useQuery({
    queryKey: ["admin-admissions", page, search, modeFilter],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
        search: search.trim(),
        mode: modeFilter,
      });
      return adminApi<AdmissionsPayload>(`/api/v1/admin/admissions?${params.toString()}`);
    },
  });

  // Live searchable student list for the New Admission Form
  const { data: studentSearchRes, isFetching: searchingStudents } = useQuery({
    queryKey: ["admin-admission-student-search", studentQuery],
    queryFn: () =>
      adminApi<{ students: StudentSearchHit[] }>(
        `/api/v1/admin/students?page=1&limit=15&search=${encodeURIComponent(studentQuery.trim())}`,
      ),
    enabled: formOpen,
  });

  const { data: fallbackCourses } = useQuery({
    queryKey: ["admin-explore-courses-fallback"],
    queryFn: () =>
      adminApi<Array<{ id: string; title: string; priceInr: number }>>("/api/v1/explore/courses"),
  });

  const coursesList = useMemo(
    () => (data?.courses && data.courses.length > 0 ? data.courses : (fallbackCourses ?? [])),
    [data?.courses, fallbackCourses],
  );
  const courseTitleMap = useMemo(
    () => new Map(coursesList.map((c) => [c.id, c.title])),
    [coursesList],
  );

  const refreshAll = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-admissions"] }),
      qc.invalidateQueries({ queryKey: ["admin-students-list"] }),
      qc.invalidateQueries({ queryKey: ["admin-students-dashboard"] }),
    ]);
  };

  const createAdmissionMut = useMutation({
    mutationFn: () =>
      adminApi<AdmissionRow & { emailSent?: boolean }>("/api/v1/admin/admissions", {
        method: "POST",
        body: JSON.stringify({
          studentId: selectedStudent!.id,
          courseId,
          paymentMethod,
          admissionMode: paymentMethod.toLowerCase().includes("online") ? "online" : "offline",
          admissionDate: new Date().toISOString().slice(0, 10),
        }),
      }),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setFormOpen(false);
      setSelectedStudent(null);
      setStudentQuery("");
      setCourseId("");
      setNotice(
        `Admission ${res.admissionNumber} & Course Enrollment complete!${res.emailSent ? " Confirmation email sent." : ""}`,
      );
      setReceiptTarget(res);
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Admission failed."),
  });

  const admissions = data?.admissions ?? [];
  const pagination = data?.pagination ?? {
    page: 1,
    limit: 25,
    total: admissions.length,
    totalPages: 1,
  };
  const summary = data?.summary ?? {
    total: 0,
    onlineCount: 0,
    offlineCount: 0,
    totalFeeCollectedInr: 0,
  };

  return (
    <AdminShell
      title="Registration & Admission"
      subtitle="Enroll registered students into courses, track payment modes & view printable receipts"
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

          <button
            type="button"
            onClick={() => {
              setSelectedStudent(null);
              setStudentQuery("");
              setCourseId("");
              setFormOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-[#1D4ED8] active:scale-95"
          >
            <UserPlus className="h-4 w-4" />
            New Admission Form
          </button>
        </div>

        {/* Summary KPI Cards */}
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {[
            { label: "Total Admissions", value: summary.total, icon: Users, mode: "all" },
            {
              label: "Online Auto-Enrolled",
              value: summary.onlineCount,
              icon: Globe,
              mode: "online",
            },
            {
              label: "Offline Desk Entries",
              value: summary.offlineCount,
              icon: BookOpen,
              mode: "offline",
            },
            {
              label: "Total Fee Collected",
              value: `₹${summary.totalFeeCollectedInr.toLocaleString("en-IN")}`,
              icon: IndianRupee,
              mode: "all",
            },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <button
                key={k.label}
                type="button"
                onClick={() => {
                  setModeFilter(k.mode);
                  setPage(1);
                }}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-[#2563EB] active:scale-[0.97]"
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

        {/* Search & Admissions Table */}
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

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student & IDs</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Enrolled Course</th>
                  <th className="px-4 py-3">Payment & Date</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                      {isFetching
                        ? "Loading admissions from Neon PostgreSQL..."
                        : "No admissions found. Click 'New Admission Form' above."}
                    </td>
                  </tr>
                ) : (
                  admissions.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        {a.studentId ? (
                          <Link
                            href={`/students/${a.studentId}`}
                            className="font-bold text-slate-900 hover:text-[#2563EB] hover:underline"
                          >
                            {a.fullName}
                          </Link>
                        ) : (
                          <p className="font-bold text-slate-900">{a.fullName}</p>
                        )}
                        <p className="text-[11px] font-semibold text-[#2563EB]">
                          {a.admissionNumber} · {a.uniqueStudentId}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-semibold text-slate-700">{a.mobileNumber}</p>
                        {a.email ? <p className="text-slate-400">{a.email}</p> : null}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span className="inline-block rounded-lg bg-blue-50 px-2.5 py-1 font-semibold text-[#2563EB]">
                          {(a.courseId ? courseTitleMap.get(a.courseId) : null) ??
                            "General Admission"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-bold text-slate-900">
                          ₹{a.registrationFeeInr.toLocaleString("en-IN")} · {a.paymentMethod}
                        </p>
                        <p className="text-slate-500">
                          {a.admissionDate} · {a.admissionMode.toUpperCase()}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptTarget(a)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2563EB] transition-all hover:bg-blue-100 active:scale-95"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          View Receipt
                        </button>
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
                ? "Syncing..."
                : `Showing ${admissions.length} of ${pagination.total} admissions (Page ${pagination.page} of ${pagination.totalPages})`}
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

      {/* Simple New Admission Form: Registered Student + Course + Payment Type */}
      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">New Admission & Enrollment</h3>
                <p className="text-xs text-slate-500">
                  Select an existing registered student, course & payment method to auto-enroll.
                </p>
              </div>
              <button type="button" onClick={() => setFormOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* 1. Searchable Registered Student Picker */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">
                    Select Registered Student *
                  </label>
                  <Link
                    href="/students?action=create#add-student"
                    className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                  >
                    + Create Student First
                  </Link>
                </div>

                {selectedStudent ? (
                  <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{selectedStudent.fullName}</p>
                      <p className="text-slate-600">
                        {selectedStudent.phone || "No phone"} · {selectedStudent.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedStudent(null)}
                      className="rounded-lg px-2 py-1 text-xs font-bold text-rose-600"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={studentQuery}
                        onChange={(e) => setStudentQuery(e.target.value)}
                        placeholder="Search student by Name, Phone, or Email..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm"
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-1">
                      {searchingStudents ? (
                        <p className="p-2 text-center text-xs text-slate-500">Searching...</p>
                      ) : (studentSearchRes?.students ?? []).length === 0 ? (
                        <p className="p-2 text-center text-xs text-slate-500">
                          No registered student found.
                        </p>
                      ) : (
                        (studentSearchRes?.students ?? []).map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setSelectedStudent(st)}
                            className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-blue-50"
                          >
                            <span className="font-bold text-slate-900">{st.fullName}</span>
                            <span className="text-slate-500">{st.phone || st.email}</span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Select Course */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Select Course *
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <option value="">Choose Course</option>
                  {coursesList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} (₹{c.priceInr.toLocaleString("en-IN")})
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. Payment Type */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Payment Mode *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <option value="Online (Auto-Enroll)">Online Payment (Auto-Enroll)</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash (Offline)</option>
                  <option value="Card">Card</option>
                  <option value="Free / Scholarship">Free / Scholarship</option>
                </select>
              </div>
            </div>

            {createAdmissionMut.isError ? (
              <p className="mt-3 text-xs font-semibold text-rose-600">
                {createAdmissionMut.error instanceof Error
                  ? createAdmissionMut.error.message
                  : "Failed to save admission."}
              </p>
            ) : null}

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedStudent || !courseId || createAdmissionMut.isPending}
                onClick={() => createAdmissionMut.mutate()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white transition-all hover:bg-[#1D4ED8] active:scale-95 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {createAdmissionMut.isPending ? "Enrolling..." : "Confirm Admission & Enroll"}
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
                  DevSamp Coaching Institute
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">Admission Receipt</h3>
                <p className="text-xs text-slate-500">
                  Receipt No:{" "}
                  {receiptTarget.receiptNumber ?? `RCPT-${receiptTarget.admissionNumber}`}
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
                <p className="text-slate-500">Phone Number</p>
                <p className="font-semibold text-slate-700">{receiptTarget.mobileNumber}</p>
              </div>
              <div>
                <p className="text-slate-500">Enrolled Course</p>
                <p className="font-semibold text-slate-700">
                  {(receiptTarget.courseId ? courseTitleMap.get(receiptTarget.courseId) : null) ??
                    "General Admission"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Payment Mode</p>
                <p className="font-semibold text-slate-700">{receiptTarget.paymentMethod}</p>
              </div>
              <div>
                <p className="text-slate-500">Amount Paid</p>
                <p className="text-base font-bold text-emerald-600">
                  ₹{receiptTarget.registrationFeeInr.toLocaleString("en-IN")}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Admission Date</p>
                <p className="font-semibold text-slate-700">{receiptTarget.admissionDate}</p>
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
