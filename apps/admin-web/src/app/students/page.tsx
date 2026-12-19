"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, KeyRound, Plus, Search, UserPlus } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverviewPayload } from "@/lib/api";

export default function AdminStudentsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  // Add student state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [batchName, setBatchName] = useState("CS Foundation — Batch A");
  const [initialPassword, setInitialPassword] = useState("");

  // Direct Password Reset (No OTP) modal state
  const [pwStudent, setPwStudent] = useState<{ id: string; fullName: string } | null>(null);
  const [newPassword, setNewPassword] = useState("");

  // Edit / Enroll modal state
  const [editStudent, setEditStudent] = useState<AdminOverviewPayload["students"][number] | null>(
    null,
  );
  const [editStatus, setEditStatus] = useState<"active" | "suspended">("active");
  const [editBatch, setEditBatch] = useState("");
  const [enrollCourseId, setEnrollCourseId] = useState("");

  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminApi<AdminOverviewPayload>("/api/v1/admin/overview"),
  });

  const addStudent = useMutation({
    mutationFn: () =>
      adminApi("/api/v1/admin/students", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          batchName: batchName.trim() || undefined,
          password: initialPassword.trim() || undefined,
        }),
      }),
    onSuccess: () => {
      setFullName("");
      setEmail("");
      setPhone("");
      setInitialPassword("");
      setNotice("New student account created in Neon PostgreSQL!");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const setPasswordMut = useMutation({
    mutationFn: () =>
      adminApi(`/api/v1/admin/students/${pwStudent!.id}/password`, {
        method: "POST",
        body: JSON.stringify({ newPassword }),
      }),
    onSuccess: () => {
      setNotice(`Password updated directly (no OTP) for ${pwStudent?.fullName}.`);
      setPwStudent(null);
      setNewPassword("");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const updateStudentMut = useMutation({
    mutationFn: async () => {
      if (!editStudent) return;
      await adminApi(`/api/v1/admin/students/${editStudent.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          batchName: editBatch.trim(),
          status: editStatus,
        }),
      });
      if (enrollCourseId) {
        await adminApi("/api/v1/admin/enrollments", {
          method: "POST",
          body: JSON.stringify({ studentId: editStudent.id, courseId: enrollCourseId }),
        });
      }
    },
    onSuccess: () => {
      setNotice("Student details & enrollment updated!");
      setEditStudent(null);
      setEnrollCourseId("");
      void qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data?.students ?? [];
    return q
      ? list.filter(
          (s) =>
            s.fullName.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q) ||
            (s.phone ?? "").toLowerCase().includes(q),
        )
      : list;
  }, [data?.students, search]);

  return (
    <AdminShell
      title="Students, Passwords & Enrollments"
      subtitle="Full control over student accounts, direct password reset without OTP, and course enrollments"
    >
      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Add Student Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addStudent.mutate();
        }}
        className="rounded-2xl border border-[#E2E8F0] bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="h-4.5 w-4.5 text-[#2563EB]" />
          <h2 className="text-sm font-bold text-slate-900">Create New Student Account</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full name *"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address *"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (+91 ...)"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <input
            type="password"
            minLength={6}
            value={initialPassword}
            onChange={(e) => setInitialPassword(e.target.value)}
            placeholder="Password (min 6, optional)"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <button
            type="submit"
            disabled={addStudent.isPending}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            Add Student
          </button>
        </div>
      </form>

      {/* Students Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-6 py-4">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#2563EB] focus:bg-white"
            />
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {filtered.length} student(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Phone &amp; Email</th>
                <th className="px-6 py-3">Batch &amp; Guardian</th>
                <th className="px-6 py-3">Last Login</th>
                <th className="px-6 py-3 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-6 py-3.5">
                    <p className="font-bold text-slate-900">{s.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {s.rollNumber ?? "No Roll"} ·{" "}
                      <span className={s.status === "active" ? "text-emerald-600" : "text-rose-600"}>
                        {s.status}
                      </span>
                    </p>
                  </td>
                  <td className="px-6 py-3.5 text-xs">
                    <p className="font-semibold text-slate-800">{s.phone ?? "No phone"}</p>
                    <p className="text-slate-500">{s.email}</p>
                  </td>
                  <td className="px-6 py-3.5 text-xs">
                    <p className="font-medium text-slate-800">{s.batchName ?? "—"}</p>
                    <p className="text-slate-500">
                      Guardian: {s.guardianName ? `${s.guardianName} (${s.guardianPhone ?? ""})` : "—"}
                    </p>
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">
                    {s.lastLoginAt
                      ? new Date(s.lastLoginAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
                      : "Never"}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPwStudent({ id: s.id, fullName: s.fullName });
                          setNewPassword("");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Set Password
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditStudent(s);
                          setEditBatch(s.batchName ?? "");
                          setEditStatus(s.status === "suspended" ? "suspended" : "active");
                          setEnrollCourseId("");
                        }}
                        className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Edit / Enroll
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Direct Set Password Modal (No OTP) */}
      {pwStudent ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPasswordMut.mutate();
            }}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-900">
              Set Password Without OTP — {pwStudent.fullName}
            </h3>
            <p className="text-xs text-slate-500">
              Admin override: immediately sets or resets this student&apos;s password in Neon DB.
            </p>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password (min 6 characters)"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPwStudent(null)}
                className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={setPasswordMut.isPending}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
              >
                {setPasswordMut.isPending ? "Saving..." : "Save Password"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Edit / Enroll Modal */}
      {editStudent ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateStudentMut.mutate();
            }}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-900">
              Manage {editStudent.fullName}
            </h3>
            <div>
              <label className="text-xs font-semibold text-slate-600">Batch Name</label>
              <input
                value={editBatch}
                onChange={(e) => setEditBatch(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Account Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as "active" | "suspended")}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm outline-none"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Grant Access to Course (Optional)
              </label>
              <select
                value={enrollCourseId}
                onChange={(e) => setEnrollCourseId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm outline-none"
              >
                <option value="">— No new enrollment —</option>
                {(data?.courses ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditStudent(null)}
                className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateStudentMut.isPending}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
              >
                {updateStudentMut.isPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </AdminShell>
  );
}
