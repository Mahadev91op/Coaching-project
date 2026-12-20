"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  CreditCard,
  History,
  Lock,
  LockOpen,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  User,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi } from "@/lib/api";

interface ProfilePayload {
  tenant: { name: string; tagline: string };
  student: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    gender: string;
    rollNumber: string | null;
    guardianName: string | null;
    status: string;
    lastLoginAt: string | null;
    createdAt: string;
  };
  admission: {
    admissionNumber: string;
    uniqueStudentId: string;
    fatherName: string | null;
    dateOfBirth: string | null;
    fullAddress: string | null;
  } | null;
  extension: {
    editHistoryJson: string;
  };
  enrolledCourses: Array<{
    enrollmentId: string;
    courseId: string;
    title: string;
    category: string;
    status: string;
    assignmentType: string;
    amountInr: number;
    paymentMethod: string;
    razorpayPaymentId: string;
    startDate: string | null;
    progressPercent: number;
    accessEnabled: boolean;
    enrolledAt: string;
    historyJson: string;
  }>;
  allCourses: Array<{
    id: string;
    title: string;
    category: string;
    priceInr: number;
  }>;
  fees: { paidInr: number; pendingInr: number; invoicesCount: number };
  attendance: { total: number; present: number; percent: number };
}

interface EditHistoryItem {
  id: string;
  summary: string;
  editedBy: string;
  editedAt: string;
}

function safeParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function StudentProfile360Page({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = use(params);
  const qc = useQueryClient();
  const [tab, setTab] = useState<"courses" | "details" | "history">("courses");
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingEnrollmentId, setPendingEnrollmentId] = useState<string | null>(null);

  // Course & Enrollment Management state (Start Date only — no Expiry Date)
  const [enrollCourseId, setEnrollCourseId] = useState("");
  const [assignmentType, setAssignmentType] = useState<"free" | "paid">("free");
  const [customAmount, setCustomAmount] = useState("0");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [transferTarget, setTransferTarget] = useState<{
    enrollmentId: string;
    currentTitle: string;
    action: "change" | "upgrade" | "transfer";
  } | null>(null);
  const [transferCourseId, setTransferCourseId] = useState("");
  const [transferNote, setTransferNote] = useState("");

  // Personal & Guardian Info (only requested fields)
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("unspecified");
  const [status, setStatus] = useState("active");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [guardianName, setGuardianName] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin-student-profile", studentId],
    queryFn: () => adminApi<ProfilePayload>(`/api/v1/admin/students/${studentId}/profile`),
  });

  useEffect(() => {
    if (!data) return;
    setFullName(data.student.fullName);
    setDateOfBirth(data.admission?.dateOfBirth ?? "");
    setGender(data.student.gender ?? "unspecified");
    setStatus(data.student.status);
    setEmail(data.student.email);
    setPhone(data.student.phone ?? "");
    setFullAddress(data.admission?.fullAddress ?? "");
    setGuardianName(data.student.guardianName ?? data.admission?.fatherName ?? "");
  }, [data]);

  const saveProfileMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      adminApi(`/api/v1/admin/students/${studentId}/profile`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      setErrorMsg(null);
      setNotice("Personal & Guardian details saved to Neon DB!");
      await qc.invalidateQueries({ queryKey: ["admin-student-profile", studentId] });
      await qc.invalidateQueries({ queryKey: ["admin-students-list"] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Failed to save profile."),
  });

  const enrollMut = useMutation({
    mutationFn: () =>
      adminApi<{ emailSent?: boolean }>("/api/v1/admin/enrollments", {
        method: "POST",
        body: JSON.stringify({
          studentId,
          courseId: enrollCourseId,
          assignmentType,
          amountInr: assignmentType === "paid" ? Number(customAmount) || 0 : 0,
          startDate,
        }),
      }),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setEnrollCourseId("");
      setNotice(
        `Student enrolled in course!${res.emailSent ? " Confirmation email sent." : ""}`,
      );
      await qc.invalidateQueries({ queryKey: ["admin-student-profile", studentId] });
      await qc.invalidateQueries({ queryKey: ["admin-students-list"] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Enrollment failed."),
  });

  const updateEnrollmentMut = useMutation({
    mutationFn: ({
      enrollmentId,
      body,
    }: {
      enrollmentId: string;
      body: Record<string, unknown>;
    }) => {
      setPendingEnrollmentId(enrollmentId);
      return adminApi<{ emailSent?: boolean }>(`/api/v1/admin/enrollments/${enrollmentId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
    },
    onSuccess: async (res) => {
      setPendingEnrollmentId(null);
      setErrorMsg(null);
      setTransferTarget(null);
      setTransferCourseId("");
      setTransferNote("");
      setNotice(
        `Course enrollment updated!${res.emailSent ? " Email notification sent to student." : ""}`,
      );
      await qc.invalidateQueries({ queryKey: ["admin-student-profile", studentId] });
      await qc.invalidateQueries({ queryKey: ["admin-students-list"] });
    },
    onError: (err) => {
      setPendingEnrollmentId(null);
      setErrorMsg(err instanceof Error ? err.message : "Update failed.");
    },
  });

  const history = safeParse<EditHistoryItem[]>(data?.extension.editHistoryJson, []);

  return (
    <AdminShell
      title={data ? `${data.student.fullName} — 360° Profile` : "Student Profile"}
      subtitle="Course & Enrollment Management, Personal & Guardian Info, and Edit History"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/students"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all duration-150 hover:border-[#2563EB] active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Students
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {notice ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                <span>{notice}</span>
              </div>
            ) : null}
            {errorMsg ? (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800">
                <ShieldAlert className="h-4 w-4" />
                <span>{errorMsg}</span>
              </div>
            ) : null}
          </div>
        </div>

        {isLoading ? (
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : isError || !data ? (
          <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            <span>{error instanceof Error ? error.message : "Could not load student profile."}</span>
            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition-transform active:scale-95"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Clean Student Summary Header */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-lg font-bold text-[#2563EB]">
                    {data.student.fullName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{data.student.fullName}</h2>
                    <p className="mt-0.5 text-xs font-semibold text-[#2563EB]">
                      Student ID: {data.student.rollNumber ?? "DS-PENDING"}
                      {data.admission ? ` · Admission: ${data.admission.admissionNumber}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {data.student.email}
                      {data.student.phone ? ` · ${data.student.phone}` : ""} · Status:{" "}
                      <span className="font-bold uppercase">{data.student.status}</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <BookOpen className="h-3.5 w-3.5 text-[#2563EB]" /> Enrolled Courses
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {data.enrolledCourses.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Users className="h-3.5 w-3.5 text-emerald-600" /> Attendance
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {data.attendance.percent}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <CreditCard className="h-3.5 w-3.5 text-emerald-600" /> Fees Paid
                  </p>
                  <p className="mt-1 text-lg font-bold text-emerald-600">
                    ₹{data.fees.paidInr.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <CreditCard className="h-3.5 w-3.5 text-rose-600" /> Fees Pending
                  </p>
                  <p className="mt-1 text-lg font-bold text-rose-600">
                    ₹{data.fees.pendingInr.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </section>

            {/* 3 Clean Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                {
                  key: "courses",
                  label: `Courses & Enrollments (${data.enrolledCourses.length})`,
                  icon: BookOpen,
                },
                { key: "details", label: "Personal & Guardian Info", icon: User },
                { key: "history", label: `Profile Edit History (${history.length})`, icon: History },
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key as typeof tab)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all duration-150 active:scale-95 ${
                      active
                        ? "bg-[#2563EB] text-white shadow-sm"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-[#2563EB]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: Courses & Enrollments */}
            {tab === "courses" ? (
              <section className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <BookOpen className="h-4.5 w-4.5 text-[#2563EB]" />
                    Enroll Student in Course (Free / Paid · Multiple Courses)
                  </h3>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="lg:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Select Course *
                      </label>
                      <select
                        value={enrollCourseId}
                        onChange={(e) => {
                          const cid = e.target.value;
                          setEnrollCourseId(cid);
                          const c = data.allCourses.find((x) => x.id === cid);
                          if (c && assignmentType === "paid") {
                            setCustomAmount(String(c.priceInr));
                          }
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                      >
                        <option value="">Choose a Course</option>
                        {data.allCourses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} (₹{c.priceInr})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Assignment Type
                      </label>
                      <select
                        value={assignmentType}
                        onChange={(e) => {
                          const next = e.target.value as "free" | "paid";
                          setAssignmentType(next);
                          const c = data.allCourses.find((x) => x.id === enrollCourseId);
                          setCustomAmount(next === "paid" ? String(c?.priceInr ?? 999) : "0");
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                      >
                        <option value="free">Free Course Assignment</option>
                        <option value="paid">Paid Course Assignment</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                  {assignmentType === "paid" ? (
                    <div className="mt-3 max-w-xs">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Course Fee Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                      />
                    </div>
                  ) : null}
                  <button
                    type="button"
                    disabled={!enrollCourseId || enrollMut.isPending}
                    onClick={() => enrollMut.mutate()}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white transition-all duration-150 hover:bg-[#1D4ED8] active:scale-95 disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    {enrollMut.isPending ? "Enrolling..." : "Enroll Student"}
                  </button>
                </div>

                {/* Enrolled Courses List */}
                <div className="space-y-4">
                  {data.enrolledCourses.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                      This student is not enrolled in any course yet. Use the form above to enroll.
                    </div>
                  ) : (
                    data.enrolledCourses.map((ec) => {
                      const isUpdating = pendingEnrollmentId === ec.enrollmentId;
                      const autoProgress =
                        ec.status === "completed" ? 100 : ec.progressPercent;
                      const evHistory = safeParse<
                        Array<{ id: string; action: string; note: string; at: string }>
                      >(ec.historyJson, []);
                      return (
                        <div
                          key={ec.enrollmentId}
                          className="rounded-2xl border border-slate-200 bg-white p-6 transition-all"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-base font-bold text-slate-900">{ec.title}</h4>
                                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#2563EB]">
                                  {ec.status}
                                </span>
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                                  {ec.assignmentType} · ₹{ec.amountInr.toLocaleString("en-IN")}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-slate-500">
                                Start Date: {ec.startDate ?? ec.enrolledAt.slice(0, 10)} · Payment:{" "}
                                {ec.paymentMethod} ({ec.razorpayPaymentId})
                              </p>
                            </div>

                            {/* Interactive Access Segmented Control + Actions */}
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    updateEnrollmentMut.mutate({
                                      enrollmentId: ec.enrollmentId,
                                      body: { action: "update", accessEnabled: true },
                                    })
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-all active:scale-95 ${
                                    ec.accessEnabled
                                      ? "bg-emerald-600 text-white shadow-sm"
                                      : "text-slate-500 hover:text-slate-800"
                                  }`}
                                >
                                  <LockOpen className="h-3 w-3" />
                                  Access ON
                                </button>
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    updateEnrollmentMut.mutate({
                                      enrollmentId: ec.enrollmentId,
                                      body: { action: "update", accessEnabled: false },
                                    })
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-all active:scale-95 ${
                                    !ec.accessEnabled
                                      ? "bg-rose-600 text-white shadow-sm"
                                      : "text-slate-500 hover:text-slate-800"
                                  }`}
                                >
                                  <Lock className="h-3 w-3" />
                                  Locked
                                </button>
                              </div>

                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  setTransferTarget({
                                    enrollmentId: ec.enrollmentId,
                                    currentTitle: ec.title,
                                    action: "upgrade",
                                  })
                                }
                                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:border-[#2563EB] active:scale-95"
                              >
                                Change / Upgrade / Transfer
                              </button>
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  updateEnrollmentMut.mutate({
                                    enrollmentId: ec.enrollmentId,
                                    body: { action: "renew" },
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2563EB] transition-all hover:bg-blue-100 active:scale-95"
                              >
                                {isUpdating ? (
                                  <RefreshCw className="h-3 w-3 animate-spin" />
                                ) : null}
                                Renew
                              </button>
                              {ec.status !== "completed" ? (
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    updateEnrollmentMut.mutate({
                                      enrollmentId: ec.enrollmentId,
                                      body: { action: "complete" },
                                    })
                                  }
                                  className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition-all hover:bg-emerald-700 active:scale-95"
                                >
                                  Complete
                                </button>
                              ) : null}
                              {ec.status !== "cancelled" ? (
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    updateEnrollmentMut.mutate({
                                      enrollmentId: ec.enrollmentId,
                                      body: { action: "cancel" },
                                    })
                                  }
                                  className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 transition-all hover:bg-rose-100 active:scale-95"
                                >
                                  Exit / Cancel
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {/* 100% Automated Course Progress Bar (Read-Only) */}
                          <div className="mt-4">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-600">
                                Automated Course Progress
                              </span>
                              <span className="font-bold text-[#2563EB]">{autoProgress}%</span>
                            </div>
                            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-2 rounded-full bg-[#2563EB] transition-all duration-300"
                                style={{ width: `${autoProgress}%` }}
                              />
                            </div>
                          </div>

                          {/* Enrollment History */}
                          {evHistory.length > 0 ? (
                            <div className="mt-4 border-t border-slate-100 pt-3">
                              <p className="text-[11px] font-bold uppercase text-slate-400">
                                Enrollment History
                              </p>
                              <div className="mt-2 space-y-1">
                                {evHistory.slice(0, 4).map((ev) => (
                                  <p key={ev.id} className="text-xs text-slate-600">
                                    <strong className="text-slate-800">{ev.action}:</strong>{" "}
                                    {ev.note} ·{" "}
                                    <span className="text-slate-400">
                                      {new Date(ev.at).toLocaleDateString("en-IN")}
                                    </span>
                                  </p>
                                ))}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            ) : null}

            {/* TAB 2: Personal & Guardian Info (Exact Requested Fields Only) */}
            {tab === "details" ? (
              <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
                <div>
                  <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    <User className="h-4 w-4" /> Personal, Contact & Guardian Information
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Full Name *
                      </label>
                      <input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter full name"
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
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Gender
                      </label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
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
                        Account Status
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="pending">Pending</option>
                        <option value="completed">Completed</option>
                        <option value="suspended">Suspended</option>
                        <option value="dropped">Dropped</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Email ID *
                      </label>
                      <input
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@email.com"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Phone Number
                      </label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit phone number"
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
                        placeholder="Parent / Guardian full name"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Address
                      </label>
                      <input
                        value={fullAddress}
                        onChange={(e) => setFullAddress(e.target.value)}
                        placeholder="Full residential address"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    disabled={saveProfileMut.isPending}
                    onClick={() =>
                      saveProfileMut.mutate({
                        fullName: fullName.trim(),
                        dateOfBirth,
                        gender,
                        status,
                        email: email.trim(),
                        phone: phone.trim(),
                        fullAddress: fullAddress.trim(),
                        guardianName: guardianName.trim(),
                        fatherName: guardianName.trim(),
                        editSummary: "Updated Personal & Guardian details",
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white transition-all duration-150 hover:bg-[#1D4ED8] active:scale-95 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    {saveProfileMut.isPending ? "Saving..." : "Save Profile Changes"}
                  </button>
                </div>
              </section>
            ) : null}

            {/* TAB 3: Profile Edit History */}
            {tab === "history" ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-sm font-bold text-slate-900">Profile Edit History</h3>
                <div className="mt-4 space-y-2.5">
                  {history.length === 0 ? (
                    <p className="text-xs text-slate-500">No edits recorded yet.</p>
                  ) : (
                    history.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-800">{h.summary}</p>
                          <p className="text-[11px] text-slate-500">By {h.editedBy}</p>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {new Date(h.editedAt).toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            ) : null}
          </>
        )}
      </div>

      {/* Course Change / Upgrade / Transfer Modal */}
      {transferTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">
              Course Change / Upgrade / Transfer
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Current Course: {transferTarget.currentTitle}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Action Type
                </label>
                <select
                  value={transferTarget.action}
                  onChange={(e) =>
                    setTransferTarget({
                      ...transferTarget,
                      action: e.target.value as "change" | "upgrade" | "transfer",
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                >
                  <option value="upgrade">Course Upgrade</option>
                  <option value="change">Course Change</option>
                  <option value="transfer">Course Transfer</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Select Target Course *
                </label>
                <select
                  value={transferCourseId}
                  onChange={(e) => setTransferCourseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                >
                  <option value="">Choose Course</option>
                  {data?.allCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} (₹{c.priceInr})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Note (Optional)
                </label>
                <input
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="Reason for upgrade or transfer"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold transition-transform active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!transferCourseId || updateEnrollmentMut.isPending}
                onClick={() =>
                  updateEnrollmentMut.mutate({
                    enrollmentId: transferTarget.enrollmentId,
                    body: {
                      action: transferTarget.action,
                      newCourseId: transferCourseId,
                      note: transferNote.trim() || undefined,
                    },
                  })
                }
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white transition-transform active:scale-95 disabled:opacity-50"
              >
                {updateEnrollmentMut.isPending ? "Saving..." : `Confirm ${transferTarget.action}`}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
