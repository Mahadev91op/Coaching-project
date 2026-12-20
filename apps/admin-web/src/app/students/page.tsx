"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

interface StudentDashboardPayload {
  counts: {
    total: number;
    active: number;
    inactive: number;
    newAdmissions: number;
    pending: number;
    completed: number;
    suspended: number;
    dropped: number;
  };
  courses?: Array<{ id: string; title: string }>;
  batchBreakdown: Array<{ batchName: string; count: number; activeCount: number }>;
  courseBreakdown: Array<{ courseId: string; title: string; enrolledCount: number }>;
  genderBreakdown: Array<{ gender: string; count: number }>;
  monthlyAdmissions: Array<{ monthKey: string; label: string; count: number }>;
  growthAnalytics: {
    currentMonthCount: number;
    previousMonthCount: number;
    growthPercent: number;
    activeRatePercent: number;
    completionRatePercent: number;
    enrolledStudentsCount: number;
  };
}

interface PaginatedStudentsPayload {
  students: Array<
    AdminOverviewPayload["students"][number] & {
      enrolledCourses: Array<{ courseId: string; title: string }>;
    }
  >;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

type StudentStatus = "active" | "inactive" | "pending" | "completed" | "suspended" | "dropped";
type StudentGender = "male" | "female" | "other" | "unspecified";

const STATUS_BADGE: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  inactive: "bg-slate-100 text-slate-700 border-slate-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  completed: "bg-blue-50 text-blue-700 border-blue-200",
  suspended: "bg-rose-50 text-rose-700 border-rose-200",
  dropped: "bg-orange-50 text-orange-700 border-orange-200",
};

export default function AdminStudentsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add student form
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<StudentGender>("male");
  const [newCourseId, setNewCourseId] = useState("");
  const [initialStatus, setInitialStatus] = useState<StudentStatus>("active");
  const [activeDate, setActiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [initialPassword, setInitialPassword] = useState("");
  const [showAddPw, setShowAddPw] = useState(false);
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);

  // Password reset modal
  const [pwStudent, setPwStudent] = useState<{ id: string; fullName: string } | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showModalPw, setShowModalPw] = useState(false);

  // Manage / Edit student modal
  const [editStudent, setEditStudent] = useState<
    PaginatedStudentsPayload["students"][number] | null
  >(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editGender, setEditGender] = useState<StudentGender>("unspecified");
  const [editStatus, setEditStatus] = useState<StudentStatus>("active");
  const [editActiveDate, setEditActiveDate] = useState("");
  const [enrollCourseId, setEnrollCourseId] = useState("");

  // Direct Email Notice modal
  const [mailStudent, setMailStudent] = useState<{
    id: string;
    fullName: string;
    email: string;
  } | null>(null);
  const [mailSubject, setMailSubject] = useState("");
  const [mailBody, setMailBody] = useState("");
  const [statusMenuId, setStatusMenuId] = useState<string | null>(null);

  const { data: pagedStudents, isFetching: listFetching } = useQuery({
    queryKey: ["admin-students-list", page, search, statusFilter, courseFilter],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
        search: search.trim(),
        status: statusFilter,
        courseId: courseFilter,
      });
      return adminApi<PaginatedStudentsPayload>(`/api/v1/admin/students?${params.toString()}`);
    },
  });

  const { data: dashboard, isFetching: dashFetching } = useQuery({
    queryKey: ["admin-students-dashboard"],
    queryFn: () => adminApi<StudentDashboardPayload>("/api/v1/admin/students/dashboard"),
  });

  const coursesList = dashboard?.courses ?? [];
  const overviewFetching = false;

  const refreshAll = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-students-list"] }),
      qc.invalidateQueries({ queryKey: ["admin-students-dashboard"] }),
    ]);
  };

  const quickStatusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: StudentStatus }) =>
      adminApi<{ emailSent?: boolean }>(`/api/v1/admin/students/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, notifyStudent: true }),
      }),
    onSuccess: async (res, vars) => {
      setErrorMsg(null);
      setNotice(
        `Status updated to ${vars.status.toUpperCase()}!${res.emailSent ? " Email sent to student." : ""}`,
      );
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Status update failed."),
  });

  const addStudent = useMutation({
    mutationFn: async () => {
      const res = await adminApi<{ id: string; emailSent?: boolean }>("/api/v1/admin/students", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          gender,
          status: initialStatus,
          activeDate,
          password: initialPassword.trim() || undefined,
          sendWelcomeEmail,
        }),
      });
      if (newCourseId && res.id) {
        await adminApi("/api/v1/admin/enrollments", {
          method: "POST",
          body: JSON.stringify({
            studentId: res.id,
            courseId: newCourseId,
            assignmentType: "free",
          }),
        });
      }
      return res;
    },
    onSuccess: async (res) => {
      setErrorMsg(null);
      setFullName("");
      setEmail("");
      setPhone("");
      setNewCourseId("");
      setInitialPassword("");
      setNotice(
        res.emailSent
          ? "Student added to Neon DB & welcome email sent!"
          : "Student added to Neon PostgreSQL!",
      );
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Failed to add student."),
  });

  const setPasswordMut = useMutation({
    mutationFn: () =>
      adminApi<{ emailSent?: boolean }>(`/api/v1/admin/students/${pwStudent!.id}/password`, {
        method: "POST",
        body: JSON.stringify({ newPassword, notifyStudent: true }),
      }),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setNotice(
        res.emailSent
          ? `Password updated (no OTP) for ${pwStudent?.fullName} & email sent!`
          : `Password updated (no OTP) for ${pwStudent?.fullName}.`,
      );
      setPwStudent(null);
      setNewPassword("");
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Password update failed."),
  });

  const updateStudentMut = useMutation({
    mutationFn: async () => {
      if (!editStudent) return { emailSent: false };
      const res = await adminApi<{ emailSent?: boolean }>(
        `/api/v1/admin/students/${editStudent.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            fullName: editName.trim() || undefined,
            phone: editPhone.trim() || undefined,
            gender: editGender,
            status: editStatus,
            activeDate: editActiveDate || undefined,
            notifyStudent: true,
          }),
        },
      );
      if (enrollCourseId) {
        await adminApi("/api/v1/admin/enrollments", {
          method: "POST",
          body: JSON.stringify({ studentId: editStudent.id, courseId: enrollCourseId }),
        });
      }
      return res;
    },
    onSuccess: async (res) => {
      setErrorMsg(null);
      setNotice(
        res?.emailSent
          ? "Student updated in Neon DB & status email sent to student!"
          : "Student details & enrollment updated in Neon DB!",
      );
      setEditStudent(null);
      setEnrollCourseId("");
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Update failed."),
  });

  const sendNoticeMut = useMutation({
    mutationFn: () =>
      adminApi<{ emailSent?: boolean }>(`/api/v1/admin/students/${mailStudent!.id}/notify`, {
        method: "POST",
        body: JSON.stringify({ subject: mailSubject.trim(), message: mailBody.trim() }),
      }),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setNotice(
        res.emailSent
          ? `Important email & notification sent to ${mailStudent?.fullName}!`
          : `In-app notification saved for ${mailStudent?.fullName}.`,
      );
      setMailStudent(null);
      setMailSubject("");
      setMailBody("");
      await refreshAll();
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Failed to send notice."),
  });

  const filtered = pagedStudents?.students ?? [];
  const pagination = pagedStudents?.pagination ?? {
    page: 1,
    limit: 25,
    total: filtered.length,
    totalPages: 1,
  };

  const counts = dashboard?.counts ?? {
    total: 0,
    active: 0,
    inactive: 0,
    newAdmissions: 0,
    pending: 0,
    completed: 0,
    suspended: 0,
    dropped: 0,
  };

  const kpiCards = [
    {
      key: "all",
      label: "Total Students",
      value: counts.total,
      icon: Users,
      accent: "bg-blue-50 text-blue-600",
    },
    {
      key: "active",
      label: "Active Students",
      value: counts.active,
      icon: UserCheck,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      key: "inactive",
      label: "Inactive Students",
      value: counts.inactive,
      icon: UserMinus,
      accent: "bg-slate-100 text-slate-600",
    },
    {
      key: "new",
      label: "New Admissions (30d)",
      value: counts.newAdmissions,
      icon: UserPlus,
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      key: "pending",
      label: "Pending Admissions",
      value: counts.pending,
      icon: Clock,
      accent: "bg-amber-50 text-amber-600",
    },
    {
      key: "completed",
      label: "Completed Students",
      value: counts.completed,
      icon: GraduationCap,
      accent: "bg-cyan-50 text-cyan-600",
    },
    {
      key: "suspended",
      label: "Suspended Students",
      value: counts.suspended,
      icon: ShieldAlert,
      accent: "bg-rose-50 text-rose-600",
    },
    {
      key: "dropped",
      label: "Dropped Students",
      value: counts.dropped,
      icon: UserX,
      accent: "bg-orange-50 text-orange-600",
    },
  ];

  const maxMonthly = Math.max(1, ...(dashboard?.monthlyAdmissions.map((m) => m.count) ?? [1]));

  return (
    <AdminShell
      title="Student Dashboard & Management"
      subtitle="Real-time admissions, batch/course/gender analytics, status control & student emails"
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
            onClick={() => void refreshAll()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${overviewFetching || dashFetching ? "animate-spin" : ""}`}
            />
            Sync Live DB
          </button>
        </div>

        {/* 1. 8 Student Dashboard KPI Cards */}
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 xl:grid-cols-8">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            const filterable = card.key !== "new";
            const selected = statusFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => {
                  if (filterable) setStatusFilter(card.key);
                }}
                className={`cursor-pointer rounded-2xl border bg-white p-4 text-left transition-all duration-150 active:scale-[0.97] ${
                  selected
                    ? "border-[#2563EB] ring-2 ring-blue-100"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-xl font-bold text-slate-900">{card.value}</span>
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-600">{card.label}</p>
              </button>
            );
          })}
        </section>

        {/* 2. Batch-wise, Course-wise, Gender-wise, Monthly Graph & Growth Analytics */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Monthly Admission Graph + Student Growth Analytics */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4.5 w-4.5 text-[#2563EB]" />
                <h2 className="text-sm font-bold text-slate-900">Monthly Admission Graph</h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <TrendingUp className="h-3 w-3" />
                {dashboard?.growthAnalytics.growthPercent ?? 0}% MoM Growth
              </span>
            </div>

            <div className="mt-5 flex h-40 items-end gap-3">
              {(dashboard?.monthlyAdmissions ?? []).map((m) => {
                const heightPct = Math.max(10, Math.round((m.count / maxMonthly) * 100));
                return (
                  <div key={m.monthKey} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-700">{m.count}</span>
                    <div className="flex h-28 w-full items-end rounded-lg bg-slate-100 p-1">
                      <div
                        className="w-full rounded-md bg-[#2563EB] transition-all duration-300"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500">{m.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
              <div>
                <p className="text-[11px] text-slate-500">Active Ratio</p>
                <p className="text-base font-bold text-slate-900">
                  {dashboard?.growthAnalytics.activeRatePercent ?? 0}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Completion Rate</p>
                <p className="text-base font-bold text-slate-900">
                  {dashboard?.growthAnalytics.completionRatePercent ?? 0}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Enrolled Students</p>
                <p className="text-base font-bold text-slate-900">
                  {dashboard?.growthAnalytics.enrolledStudentsCount ?? 0}
                </p>
              </div>
            </div>
          </div>

          {/* Course-wise & Gender-wise */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4.5 w-4.5 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">Course-wise Students</h2>
              </div>
              <div className="mt-3 space-y-2.5">
                {(dashboard?.courseBreakdown ?? []).slice(0, 5).map((c) => (
                  <button
                    key={c.courseId}
                    type="button"
                    onClick={() =>
                      setCourseFilter((cur) => (cur === c.courseId ? "all" : c.courseId))
                    }
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-semibold text-slate-700">{c.title}</span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                        {c.enrolledCount}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100">
                      <div
                        className="h-1.5 rounded-full bg-emerald-500"
                        style={{
                          width: `${Math.max(8, Math.round((c.enrolledCount / Math.max(1, counts.total)) * 100))}%`,
                        }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2">
                <Users className="h-4.5 w-4.5 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">Gender-wise Statistics</h2>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(dashboard?.genderBreakdown ?? []).map((g) => (
                  <div
                    key={g.gender}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="capitalize text-slate-600">{g.gender}</span>
                    <span className="font-bold text-slate-900">{g.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Add Student Form */}
        <section id="add-student" className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <UserPlus className="h-4.5 w-4.5 text-[#2563EB]" />
            <h2 className="text-sm font-bold text-slate-900">Add New Student</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name *</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter full name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email ID *</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@email.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Phone Number
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Assign Course (Optional)
              </label>
              <select
                value={newCourseId}
                onChange={(e) => setNewCourseId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              >
                <option value="">No Course Yet</option>
                {coursesList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as StudentGender)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="unspecified">Unspecified</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
              <select
                value={initialStatus}
                onChange={(e) => setInitialStatus(e.target.value as StudentStatus)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              >
                <option value="active">Active</option>
                <option value="pending">Pending Admission</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Active Date</label>
              <input
                type="date"
                value={activeDate}
                onChange={(e) => setActiveDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Initial Password
              </label>
              <div className="relative">
                <input
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  type={showAddPw ? "text" : "password"}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-9 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowAddPw((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showAddPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                disabled={!fullName.trim() || !email.trim() || addStudent.isPending}
                onClick={() => addStudent.mutate()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {addStudent.isPending ? "Saving..." : "Create Student"}
              </button>
            </div>
          </div>
          <label className="mt-3 inline-flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={sendWelcomeEmail}
              onChange={(e) => setSendWelcomeEmail(e.target.checked)}
              className="rounded border-slate-300"
            />
            Send automatic welcome email on admission
          </label>
        </section>

        {/* 4. Students Table with Search, Filters & Instant Actions */}
        <section className="rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, email, phone, or roll number..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="suspended">Suspended</option>
                <option value="dropped">Dropped</option>
              </select>
              <select
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="all">All Courses</option>
                {coursesList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Enrolled Courses & Gender</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/students/${s.id}`}
                        className="font-bold text-slate-900 hover:text-[#2563EB] hover:underline"
                      >
                        {s.fullName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {s.email} {s.phone ? `· ${s.phone}` : ""}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-400">
                        {s.rollNumber ?? "No Roll No"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {s.enrolledCourses.length === 0 ? (
                          <span className="text-xs text-slate-400">No courses enrolled</span>
                        ) : (
                          s.enrolledCourses.map((c) => (
                            <span
                              key={c.courseId}
                              className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]"
                            >
                              {c.title}
                            </span>
                          ))
                        )}
                      </div>
                      <p className="mt-1 text-[11px] capitalize text-slate-500">
                        Gender: {s.gender ?? "unspecified"} · Active Date:{" "}
                        {new Date(s.createdAt).toLocaleDateString("en-IN")}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="relative inline-block">
                        <button
                          type="button"
                          onClick={() => setStatusMenuId((cur) => (cur === s.id ? null : s.id))}
                          title="Click to change status"
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase transition-all hover:opacity-85 active:scale-95 ${
                            STATUS_BADGE[s.status] ?? STATUS_BADGE.inactive
                          }`}
                        >
                          {s.status}
                        </button>
                        {statusMenuId === s.id ? (
                          <div className="absolute left-0 top-7 z-30 w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                            <button
                              type="button"
                              disabled={quickStatusMut.isPending}
                              onClick={() => {
                                setStatusMenuId(null);
                                quickStatusMut.mutate({
                                  id: s.id,
                                  status: s.status === "active" ? "inactive" : "active",
                                });
                              }}
                              className={`w-full cursor-pointer rounded-lg px-2.5 py-1.5 text-left text-xs font-bold transition-colors active:scale-95 ${
                                s.status === "active"
                                  ? "text-rose-600 hover:bg-rose-50"
                                  : "text-emerald-600 hover:bg-emerald-50"
                              }`}
                            >
                              {s.status === "active" ? "Click to Deactivate" : "Click to Activate"}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {s.lastLoginAt
                        ? new Date(s.lastLoginAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Never"}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Link
                          href={`/students/${s.id}`}
                          className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-600 transition-all hover:bg-indigo-100 active:scale-95"
                        >
                          360° Profile
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditStudent(s);
                            setEditName(s.fullName);
                            setEditPhone(s.phone ?? "");
                            setEditGender((s.gender as StudentGender) ?? "unspecified");
                            setEditStatus((s.status as StudentStatus) ?? "active");
                            setEditActiveDate(s.createdAt.slice(0, 10));
                          }}
                          className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-100 active:scale-95"
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPwStudent({ id: s.id, fullName: s.fullName });
                            setNewPassword("");
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-[#2563EB] transition-all hover:bg-blue-100 active:scale-95"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Password
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMailStudent({ id: s.id, fullName: s.fullName, email: s.email });
                            setMailSubject("");
                            setMailBody("");
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-200 active:scale-95"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          Email
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Server-side Pagination Controls (100k+ ready) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs">
            <span className="text-slate-500">
              {listFetching
                ? "Syncing page..."
                : `Showing ${filtered.length} of ${pagination.total} students (Page ${pagination.page} of ${pagination.totalPages})`}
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

      {/* Password Reset Modal */}
      {pwStudent ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Set Password — {pwStudent.fullName}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Admin power: updates password in Neon DB without OTP and sends an email alert.
            </p>
            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                New Password (min 6 chars) *
              </label>
              <div className="relative">
                <input
                  type={showModalPw ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-4 pr-10 text-sm outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={() => setShowModalPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showModalPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {setPasswordMut.isError ? (
              <p className="mt-2 text-xs font-semibold text-rose-600">
                {setPasswordMut.error instanceof Error
                  ? setPasswordMut.error.message
                  : "Failed to update password."}
              </p>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPwStudent(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={newPassword.length < 6 || setPasswordMut.isPending}
                onClick={() => setPasswordMut.mutate()}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {setPasswordMut.isPending ? "Updating..." : "Save Password"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Manage Student Modal */}
      {editStudent ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Manage — {editStudent.fullName}</h3>
            <p className="mt-1 text-xs text-slate-500">
              Changes save immediately to Neon DB. Important status updates email the student.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Phone Number
                </label>
                <input
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="Phone"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Gender</label>
                  <select
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value as StudentGender)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="unspecified">Unspecified</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as StudentStatus)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="suspended">Suspended</option>
                    <option value="dropped">Dropped</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Active Date
                </label>
                <input
                  type="date"
                  value={editActiveDate}
                  onChange={(e) => setEditActiveDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Enroll in Course (Optional)
                </label>
                <select
                  value={enrollCourseId}
                  onChange={(e) => setEnrollCourseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <option value="">No Additional Course</option>
                  {coursesList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditStudent(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updateStudentMut.isPending}
                onClick={() => updateStudentMut.mutate()}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {updateStudentMut.isPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Direct Email Notice Modal */}
      {mailStudent ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Send Important Notice — {mailStudent.fullName}
            </h3>
            <p className="mt-1 text-xs text-slate-500">To: {mailStudent.email}</p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Email Subject *
                </label>
                <input
                  value={mailSubject}
                  onChange={(e) => setMailSubject(e.target.value)}
                  placeholder="Enter subject"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Message *</label>
                <textarea
                  value={mailBody}
                  onChange={(e) => setMailBody(e.target.value)}
                  placeholder="Write important message for the student..."
                  rows={4}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMailStudent(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  mailSubject.trim().length < 3 ||
                  mailBody.trim().length < 5 ||
                  sendNoticeMut.isPending
                }
                onClick={() => sendNoticeMut.mutate()}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {sendNoticeMut.isPending ? "Sending..." : "Send Email & Notify"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
