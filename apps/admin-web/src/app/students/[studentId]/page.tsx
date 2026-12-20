"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  History,
  IdCard,
  MapPin,
  MessageSquarePlus,
  PhoneCall,
  Plus,
  Printer,
  QrCode,
  Save,
  ShieldAlert,
  StickyNote,
  Tag,
  Trash2,
  Upload,
  User,
  Users,
  X,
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
    batchName: string | null;
    avatarUrl: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
    guardianRelation: string | null;
    status: string;
    lastLoginAt: string | null;
    createdAt: string;
  };
  admission: {
    admissionNumber: string;
    uniqueStudentId: string;
    admissionDate: string;
    admissionSource: string;
    fatherName: string | null;
    motherName: string | null;
    dateOfBirth: string | null;
    bloodGroup: string | null;
    alternateMobile: string | null;
    whatsappNumber: string | null;
    fullAddress: string | null;
    city: string | null;
    district: string | null;
    state: string | null;
    pinCode: string | null;
    previousSchool: string | null;
    previousClass: string | null;
    previousMarks: string | null;
  } | null;
  extension: {
    emergencyName: string | null;
    emergencyPhone: string | null;
    emergencyRelation: string | null;
    importantRemarks: string | null;
    notesJson: string;
    customFieldsJson: string;
    tagsJson: string;
    documentsJson: string;
    editHistoryJson: string;
    isVerified: boolean;
    verifiedAt: string | null;
  };
  enrolledCourses: Array<{
    enrollmentId: string;
    courseId: string;
    title: string;
    category: string;
    status: string;
    assignmentType: string;
    amountInr: number;
    paymentProvider: string;
    paymentMethod: string;
    razorpayPaymentId: string;
    startDate: string | null;
    endDate: string | null;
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

interface DocItem {
  name: string;
  verified: boolean;
  ref?: string;
}

interface NoteItem {
  id: string;
  text: string;
  author: string;
  createdAt: string;
}

interface CustomFieldItem {
  key: string;
  value: string;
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
  const [tab, setTab] = useState<"courses" | "details" | "documents" | "notes" | "history">(
    "courses",
  );
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Course & Enrollment Management state
  const [enrollCourseId, setEnrollCourseId] = useState("");
  const [assignmentType, setAssignmentType] = useState<"free" | "paid">("free");
  const [customAmount, setCustomAmount] = useState("0");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [transferTarget, setTransferTarget] = useState<{
    enrollmentId: string;
    currentTitle: string;
    action: "change" | "upgrade" | "transfer";
  } | null>(null);
  const [transferCourseId, setTransferCourseId] = useState("");
  const [transferNote, setTransferNote] = useState("");

  // Editable fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("unspecified");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [status, setStatus] = useState("active");
  const [fatherName, setFatherName] = useState("");
  const [motherName, setMotherName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [alternateMobile, setAlternateMobile] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [emergencyRelation, setEmergencyRelation] = useState("");

  // Extensions
  const [importantRemarks, setImportantRemarks] = useState("");
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [newNote, setNewNote] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [customFields, setCustomFields] = useState<CustomFieldItem[]>([]);
  const [cfKey, setCfKey] = useState("");
  const [cfVal, setCfVal] = useState("");
  const [documents, setDocuments] = useState<DocItem[]>([]);
  const [newDocName, setNewDocName] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-student-profile", studentId],
    queryFn: () => adminApi<ProfilePayload>(`/api/v1/admin/students/${studentId}/profile`),
  });

  useEffect(() => {
    if (!data) return;
    setFullName(data.student.fullName);
    setEmail(data.student.email);
    setPhone(data.student.phone ?? "");
    setGender(data.student.gender ?? "unspecified");
    setAvatarUrl(data.student.avatarUrl ?? "");
    setStatus(data.student.status);
    setGuardianName(data.student.guardianName ?? "");
    setGuardianPhone(data.student.guardianPhone ?? "");
    setGuardianRelation(data.student.guardianRelation ?? "");
    setFatherName(data.admission?.fatherName ?? "");
    setMotherName(data.admission?.motherName ?? "");
    setDateOfBirth(data.admission?.dateOfBirth ?? "");
    setBloodGroup(data.admission?.bloodGroup ?? "");
    setAlternateMobile(data.admission?.alternateMobile ?? "");
    setWhatsappNumber(data.admission?.whatsappNumber ?? "");
    setFullAddress(data.admission?.fullAddress ?? "");
    setCity(data.admission?.city ?? "");
    setDistrict(data.admission?.district ?? "");
    setStateName(data.admission?.state ?? "");
    setPinCode(data.admission?.pinCode ?? "");
    setEmergencyName(data.extension.emergencyName ?? "");
    setEmergencyPhone(data.extension.emergencyPhone ?? "");
    setEmergencyRelation(data.extension.emergencyRelation ?? "");
    setImportantRemarks(data.extension.importantRemarks ?? "");
    setNotes(safeParse<NoteItem[]>(data.extension.notesJson, []));
    setTags(safeParse<string[]>(data.extension.tagsJson, []));
    setCustomFields(safeParse<CustomFieldItem[]>(data.extension.customFieldsJson, []));
    setDocuments(safeParse<DocItem[]>(data.extension.documentsJson, []));
  }, [data]);

  const saveProfileMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      adminApi(`/api/v1/admin/students/${studentId}/profile`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      setErrorMsg(null);
      setNotice("Profile changes saved to Neon PostgreSQL & logged in Edit History!");
      await qc.invalidateQueries({ queryKey: ["admin-student-profile", studentId] });
      await qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Failed to save profile."),
  });

  const verifyMut = useMutation({
    mutationFn: (verified: boolean) =>
      adminApi<{ isVerified: boolean; emailSent: boolean }>(
        `/api/v1/admin/students/${studentId}/verify`,
        {
          method: "POST",
          body: JSON.stringify({ verified }),
        },
      ),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setNotice(
        res.isVerified
          ? `Student Profile VERIFIED!${res.emailSent ? " Verification email sent." : ""}`
          : "Profile verification removed.",
      );
      await qc.invalidateQueries({ queryKey: ["admin-student-profile", studentId] });
    },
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
          endDate,
        }),
      }),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setEnrollCourseId("");
      setNotice(
        `Student enrolled in course!${res.emailSent ? " Confirmation email sent." : ""}`,
      );
      await qc.invalidateQueries({ queryKey: ["admin-student-profile", studentId] });
      await qc.invalidateQueries({ queryKey: ["admin-overview"] });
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
    }) =>
      adminApi<{ emailSent?: boolean }>(`/api/v1/admin/enrollments/${enrollmentId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: async (res) => {
      setErrorMsg(null);
      setTransferTarget(null);
      setTransferCourseId("");
      setTransferNote("");
      setNotice(
        `Enrollment updated in Neon DB!${res.emailSent ? " Email notification sent." : ""}`,
      );
      await qc.invalidateQueries({ queryKey: ["admin-student-profile", studentId] });
      await qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Update failed."),
  });

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const history = safeParse<EditHistoryItem[]>(data?.extension.editHistoryJson, []);
  const qrPayload = data
    ? JSON.stringify({
        id: data.student.rollNumber || data.student.id,
        name: data.student.fullName,
        batch: data.student.batchName,
        verified: data.extension.isVerified,
      })
    : "";
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(qrPayload)}`;

  return (
    <AdminShell
      title={data ? `${data.student.fullName} — 360° Profile` : "Student Profile"}
      subtitle="Complete Digital Student Profile, ID Card, QR Code, Documents, Notes & Edit History"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/students"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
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

        {isLoading || !data ? (
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : (
          <>
            {/* Digital Student Profile Header Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                <div className="flex items-center gap-4">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={data.student.fullName}
                      className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 text-xl font-bold text-[#2563EB]">
                      {data.student.fullName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-900">{data.student.fullName}</h2>
                      {data.extension.isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Verified Profile
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                          Unverified
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#2563EB]">
                      Student ID: {data.student.rollNumber ?? "DS-PENDING"}
                      {data.admission ? ` · Admission: ${data.admission.admissionNumber}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {data.student.batchName ?? "Unassigned Batch"} · {data.student.email}
                      {data.student.phone ? ` · ${data.student.phone}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={verifyMut.isPending}
                    onClick={() => verifyMut.mutate(!data.extension.isVerified)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
                      data.extension.isVerified
                        ? "border border-slate-200 bg-slate-50 text-slate-700"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    <BadgeCheck className="h-4 w-4" />
                    {data.extension.isVerified ? "Unverify" : "Verify Profile"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIdCardOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
                  >
                    <IdCard className="h-4 w-4" />
                    Student ID Card & QR
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700"
                  >
                    <Printer className="h-4 w-4" />
                    Print Digital Profile
                  </button>
                </div>
              </div>

              {/* Academic, Attendance & Fee Quick Strip */}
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

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                {
                  key: "courses",
                  label: `Courses & Enrollments (${data.enrolledCourses.length})`,
                  icon: BookOpen,
                },
                { key: "details", label: "Personal, Parent, Guardian & Contact", icon: User },
                { key: "documents", label: `Documents (${documents.length})`, icon: FileCheck2 },
                { key: "notes", label: "Notes, Remarks, Tags & Custom Fields", icon: StickyNote },
                { key: "history", label: `Profile Edit History (${history.length})`, icon: History },
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key as typeof tab)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
                      active
                        ? "bg-[#2563EB] text-white"
                        : "border border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 0: Courses & Enrollments Management */}
            {tab === "courses" ? (
              <section className="space-y-6">
                {/* Enroll in Course Form */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <BookOpen className="h-4.5 w-4.5 text-[#2563EB]" />
                    Enroll Student in Course (Free / Paid · Multiple Courses)
                  </h3>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        End / Expiry Date
                      </label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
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
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    {enrollMut.isPending ? "Enrolling..." : "Enroll Student"}
                  </button>
                </div>

                {/* Enrolled Courses List + Purchase & Enrollment History */}
                <div className="space-y-4">
                  {data.enrolledCourses.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                      This student is not enrolled in any course yet. Use the form above to assign a
                      Free or Paid course.
                    </div>
                  ) : (
                    data.enrolledCourses.map((ec) => {
                      const isExpired =
                        Boolean(ec.endDate) &&
                        new Date(ec.endDate!) < new Date() &&
                        ec.status === "active";
                      const evHistory = safeParse<
                        Array<{ id: string; action: string; note: string; at: string }>
                      >(ec.historyJson, []);
                      return (
                        <div
                          key={ec.enrollmentId}
                          className="rounded-2xl border border-slate-200 bg-white p-6"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-base font-bold text-slate-900">{ec.title}</h4>
                                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#2563EB]">
                                  {isExpired ? "EXPIRED" : ec.status}
                                </span>
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                                  {ec.assignmentType} · ₹{ec.amountInr.toLocaleString("en-IN")}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-slate-500">
                                Start: {ec.startDate ?? ec.enrolledAt.slice(0, 10)} · End:{" "}
                                {ec.endDate ?? "Lifetime"} · Payment: {ec.paymentMethod} (
                                {ec.razorpayPaymentId})
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateEnrollmentMut.mutate({
                                    enrollmentId: ec.enrollmentId,
                                    body: {
                                      action: "update",
                                      accessEnabled: !ec.accessEnabled,
                                    },
                                  })
                                }
                                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                                  ec.accessEnabled
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-rose-50 text-rose-700"
                                }`}
                              >
                                {ec.accessEnabled ? "Access: ON" : "Access: LOCKED"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setTransferTarget({
                                    enrollmentId: ec.enrollmentId,
                                    currentTitle: ec.title,
                                    action: "upgrade",
                                  })
                                }
                                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                              >
                                Change / Upgrade / Transfer
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateEnrollmentMut.mutate({
                                    enrollmentId: ec.enrollmentId,
                                    body: { action: "renew" },
                                  })
                                }
                                className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-[#2563EB]"
                              >
                                Renew (+1 Yr)
                              </button>
                              {ec.status !== "completed" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateEnrollmentMut.mutate({
                                      enrollmentId: ec.enrollmentId,
                                      body: { action: "complete" },
                                    })
                                  }
                                  className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white"
                                >
                                  Complete
                                </button>
                              ) : null}
                              {ec.status !== "cancelled" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateEnrollmentMut.mutate({
                                      enrollmentId: ec.enrollmentId,
                                      body: { action: "cancel" },
                                    })
                                  }
                                  className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600"
                                >
                                  Cancel
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {/* Course Progress Bar */}
                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            <span className="text-xs font-semibold text-slate-600">
                              Course Progress: {ec.progressPercent}%
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              defaultValue={ec.progressPercent}
                              onMouseUp={(e) =>
                                updateEnrollmentMut.mutate({
                                  enrollmentId: ec.enrollmentId,
                                  body: {
                                    action: "update",
                                    progressPercent: Number((e.target as HTMLInputElement).value),
                                  },
                                })
                              }
                              className="w-48"
                            />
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

            {/* TAB 1: Full Profile Edit Form */}
            {tab === "details" ? (
              <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
                    <Upload className="h-4 w-4" />
                    Change Profile Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="Or paste Profile Photo URL"
                    className="min-w-[240px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>

                {/* Personal & Academic */}
                <div>
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    <User className="h-4 w-4" /> Personal & Academic Information
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Full Name
                      </label>
                      <input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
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
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Gender
                      </label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                        <option value="unspecified">Unspecified</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Blood Group
                      </label>
                      <input
                        value={bloodGroup}
                        onChange={(e) => setBloodGroup(e.target.value)}
                        placeholder="e.g. O+"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Account Status
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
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
                </div>

                {/* Contact & Address */}
                <div>
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    <MapPin className="h-4 w-4" /> Contact & Address Information
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Mobile Number"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={alternateMobile}
                      onChange={(e) => setAlternateMobile(e.target.value)}
                      placeholder="Alternate Mobile"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="WhatsApp Number"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={fullAddress}
                      onChange={(e) => setFullAddress(e.target.value)}
                      placeholder="Full Address"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm sm:col-span-2"
                    />
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="District"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="State"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="PIN Code"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                {/* Parent, Guardian & Emergency Contact */}
                <div>
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    <PhoneCall className="h-4 w-4" /> Parent, Guardian & Emergency Contact
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      placeholder="Father's Name"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={motherName}
                      onChange={(e) => setMotherName(e.target.value)}
                      placeholder="Mother's Name"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="Guardian Name"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="Guardian Phone"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={guardianRelation}
                      onChange={(e) => setGuardianRelation(e.target.value)}
                      placeholder="Guardian Relation"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                      placeholder="Emergency Contact Name"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      placeholder="Emergency Contact Phone"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                    <input
                      value={emergencyRelation}
                      onChange={(e) => setEmergencyRelation(e.target.value)}
                      placeholder="Emergency Relation"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    disabled={saveProfileMut.isPending}
                    onClick={() =>
                      saveProfileMut.mutate({
                        fullName: fullName.trim(),
                        email: email.trim(),
                        phone: phone.trim(),
                        gender,
                        avatarUrl: avatarUrl.trim(),
                        status,
                        fatherName: fatherName.trim(),
                        motherName: motherName.trim(),
                        dateOfBirth,
                        bloodGroup: bloodGroup.trim(),
                        alternateMobile: alternateMobile.trim(),
                        whatsappNumber: whatsappNumber.trim(),
                        fullAddress: fullAddress.trim(),
                        city: city.trim(),
                        district: district.trim(),
                        state: stateName.trim(),
                        pinCode: pinCode.trim(),
                        guardianName: guardianName.trim(),
                        guardianPhone: guardianPhone.trim(),
                        guardianRelation: guardianRelation.trim(),
                        emergencyName: emergencyName.trim(),
                        emergencyPhone: emergencyPhone.trim(),
                        emergencyRelation: emergencyRelation.trim(),
                        editSummary: "Updated Personal, Contact, Parent & Emergency details",
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
                  >
                    <Save className="h-4 w-4" />
                    {saveProfileMut.isPending ? "Saving..." : "Save Profile Changes"}
                  </button>
                </div>
              </section>
            ) : null}

            {/* TAB 2: Student Documents */}
            {tab === "documents" ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-sm font-bold text-slate-900">Student Documents</h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  <input
                    value={newDocName}
                    onChange={(e) => setNewDocName(e.target.value)}
                    placeholder="Document Name (e.g. Aadhar Card, 12th Marksheet)"
                    className="min-w-[240px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="button"
                    disabled={!newDocName.trim()}
                    onClick={() => {
                      const next = [...documents, { name: newDocName.trim(), verified: false }];
                      setDocuments(next);
                      setNewDocName("");
                      saveProfileMut.mutate({
                        documentsJson: JSON.stringify(next),
                        editSummary: `Added document: ${newDocName.trim()}`,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" /> Add Document
                  </button>
                </div>

                <div className="mt-4 space-y-2.5">
                  {documents.length === 0 ? (
                    <p className="text-xs text-slate-500">No documents added yet.</p>
                  ) : (
                    documents.map((doc, idx) => (
                      <div
                        key={`${doc.name}-${idx}`}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs"
                      >
                        <label className="flex items-center gap-2.5 font-semibold text-slate-800">
                          <input
                            type="checkbox"
                            checked={doc.verified}
                            onChange={(e) => {
                              const next = documents.map((d, i) =>
                                i === idx ? { ...d, verified: e.target.checked } : d,
                              );
                              setDocuments(next);
                              saveProfileMut.mutate({
                                documentsJson: JSON.stringify(next),
                                editSummary: `${e.target.checked ? "Verified" : "Unverified"} document: ${doc.name}`,
                              });
                            }}
                          />
                          <span>{doc.name}</span>
                        </label>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            doc.verified
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {doc.verified ? "Verified" : "Pending"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            ) : null}

            {/* TAB 3: Notes, Important Remarks, Tags & Custom Fields */}
            {tab === "notes" ? (
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Important Remarks + Tags */}
                <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Important Remarks</h3>
                    <textarea
                      value={importantRemarks}
                      onChange={(e) => setImportantRemarks(e.target.value)}
                      rows={3}
                      placeholder="Highlight important academic, scholarship, or discipline remarks..."
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        saveProfileMut.mutate({
                          importantRemarks: importantRemarks.trim(),
                          editSummary: "Updated Important Remarks",
                        })
                      }
                      className="mt-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
                    >
                      Save Remarks
                    </button>
                  </div>

                  <div className="border-t border-slate-100 pt-5">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <Tag className="h-4 w-4 text-[#2563EB]" /> Student Tags
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]"
                        >
                          {t}
                          <button
                            type="button"
                            onClick={() => {
                              const next = tags.filter((x) => x !== t);
                              setTags(next);
                              saveProfileMut.mutate({
                                tagsJson: JSON.stringify(next),
                                editSummary: `Removed tag: ${t}`,
                              });
                            }}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <input
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        placeholder="Add tag (e.g. Scholarship, Topper)"
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        disabled={!newTag.trim()}
                        onClick={() => {
                          const next = Array.from(new Set([...tags, newTag.trim()]));
                          setTags(next);
                          setNewTag("");
                          saveProfileMut.mutate({
                            tagsJson: JSON.stringify(next),
                            editSummary: `Added tag: ${newTag.trim()}`,
                          });
                        }}
                        className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        Add Tag
                      </button>
                    </div>
                  </div>
                </div>

                {/* Student Notes + Custom Fields */}
                <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <MessageSquarePlus className="h-4 w-4 text-[#2563EB]" /> Student Notes
                    </h3>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="Write a note..."
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                      />
                      <button
                        type="button"
                        disabled={!newNote.trim()}
                        onClick={() => {
                          const next: NoteItem[] = [
                            {
                              id: crypto.randomUUID(),
                              text: newNote.trim(),
                              author: "Admin",
                              createdAt: new Date().toISOString(),
                            },
                            ...notes,
                          ];
                          setNotes(next);
                          setNewNote("");
                          saveProfileMut.mutate({
                            notesJson: JSON.stringify(next),
                            editSummary: "Added a student note",
                          });
                        }}
                        className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        Add Note
                      </button>
                    </div>
                    <div className="mt-3 space-y-2">
                      {notes.map((n) => (
                        <div
                          key={n.id}
                          className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                        >
                          <div>
                            <p className="font-medium text-slate-800">{n.text}</p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {n.author} · {new Date(n.createdAt).toLocaleString("en-IN")}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = notes.filter((x) => x.id !== n.id);
                              setNotes(next);
                              saveProfileMut.mutate({
                                notesJson: JSON.stringify(next),
                                editSummary: "Deleted a student note",
                              });
                            }}
                            className="text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-5">
                    <h3 className="text-sm font-bold text-slate-900">Custom Fields</h3>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <input
                        value={cfKey}
                        onChange={(e) => setCfKey(e.target.value)}
                        placeholder="Field Label (e.g. Hostel Room)"
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                      />
                      <input
                        value={cfVal}
                        onChange={(e) => setCfVal(e.target.value)}
                        placeholder="Value (e.g. B-204)"
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!cfKey.trim() || !cfVal.trim()}
                      onClick={() => {
                        const next = [...customFields, { key: cfKey.trim(), value: cfVal.trim() }];
                        setCustomFields(next);
                        setCfKey("");
                        setCfVal("");
                        saveProfileMut.mutate({
                          customFieldsJson: JSON.stringify(next),
                          editSummary: `Added custom field: ${cfKey.trim()}`,
                        });
                      }}
                      className="mt-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                    >
                      Add Custom Field
                    </button>
                    <div className="mt-3 space-y-1.5">
                      {customFields.map((cf, idx) => (
                        <div
                          key={`${cf.key}-${idx}`}
                          className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span>
                            <strong>{cf.key}:</strong> {cf.value}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const next = customFields.filter((_, i) => i !== idx);
                              setCustomFields(next);
                              saveProfileMut.mutate({
                                customFieldsJson: JSON.stringify(next),
                                editSummary: `Removed custom field: ${cf.key}`,
                              });
                            }}
                            className="text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {/* TAB 4: Profile Edit History */}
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
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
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
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                Confirm {transferTarget.action}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Printable Student ID Card + QR Code Modal */}
      {idCardOpen && data ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  {data.tenant.name}
                </p>
                <h3 className="text-base font-bold text-slate-900">Student ID Card</h3>
              </div>
              <button type="button" onClick={() => setIdCardOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center text-center">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={data.student.fullName}
                  className="h-24 w-24 rounded-2xl border-2 border-[#2563EB] object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-bold text-[#2563EB]">
                  {data.student.fullName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <h4 className="mt-3 text-lg font-bold text-slate-900">{data.student.fullName}</h4>
              <p className="text-xs font-bold text-[#2563EB]">
                ID: {data.student.rollNumber ?? data.student.id.slice(0, 8).toUpperCase()}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {data.student.batchName ?? "General Batch"}
              </p>

              <div className="mt-4 grid w-full grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-left text-[11px]">
                <div>
                  <span className="text-slate-400">Blood Group:</span>{" "}
                  <strong className="text-slate-800">{bloodGroup || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Emergency:</span>{" "}
                  <strong className="text-slate-800">
                    {emergencyPhone || data.student.phone || "—"}
                  </strong>
                </div>
              </div>

              <div className="mt-4 flex flex-col items-center">
                <img
                  src={qrImageUrl}
                  alt="Student QR Code"
                  width={120}
                  height={120}
                  className="rounded-xl border border-slate-200 bg-white p-1.5"
                />
                <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <QrCode className="h-3.5 w-3.5" /> Scan for Digital Student Profile
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
              >
                <Printer className="h-4 w-4" /> Print ID Card
              </button>
              <button
                type="button"
                onClick={() => setIdCardOpen(false)}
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
