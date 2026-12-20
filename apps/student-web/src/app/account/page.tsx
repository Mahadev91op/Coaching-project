"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  User,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PublicHeader } from "@/components/PublicHeader";
import { webApi, webSession } from "@/lib/api";

interface ProfilePayload {
  tenant: { name: string };
  student: {
    fullName: string;
    email: string;
    phone: string | null;
    rollNumber: string | null;
    batchName: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
    guardianRelation: string | null;
    language: string;
    notificationsEnabled?: boolean;
  };
}

function playCalendarChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    for (const n of [
      { freq: 1046.5, start: 0, dur: 0.14 },
      { freq: 1318.5, start: 0.12, dur: 0.24 },
    ]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
    }
  } catch {
    // ignore autoplay restriction
  }
}

/**
 * Pre-Enrollment Account Profile & Settings (Web parity with Mobile /account-profile).
 * Uses PublicHeader & Light-Blue Web theme (kept distinct from in-batch /dashboard/profile).
 */
export default function WebAccountProfilePage() {
  const router = useRouter();
  const qc = useQueryClient();
  const userId = webSession.getUserId();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("");
  const [language, setLanguage] = useState("English");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Real Email OTP Linking state
  const [emailModal, setEmailModal] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [emailStep, setEmailStep] = useState<"input" | "otp">("input");
  const [otpInput, setOtpInput] = useState("");
  const [emailMsg, setEmailMsg] = useState<string | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);

  const [notifChecked, setNotifChecked] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) router.replace("/login");
  }, [router, userId]);

  const { data, isLoading } = useQuery({
    queryKey: ["web-account-profile", userId],
    queryFn: () => webApi<ProfilePayload>("/api/v1/student/profile"),
    enabled: Boolean(userId),
  });

  const enrollmentsQuery = useQuery({
    queryKey: ["web-account-enrollments", userId],
    queryFn: () => webApi<Array<{ courseId: string }>>("/api/v1/student/enrollments"),
    enabled: Boolean(userId),
  });

  useEffect(() => {
    if (typeof data?.student?.notificationsEnabled === "boolean") {
      setNotifChecked(data.student.notificationsEnabled);
    }
  }, [data?.student?.notificationsEnabled]);

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, string | boolean>) =>
      webApi("/api/v1/student/profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setEditing(false);
      setSavedMsg("Account updated in Neon PostgreSQL!");
      void qc.invalidateQueries({ queryKey: ["web-account-profile"] });
      void qc.invalidateQueries({ queryKey: ["web-profile"] });
    },
  });

  const startEdit = () => {
    if (!data) return;
    setFullName(data.student.fullName);
    setPhone(data.student.phone ?? "");
    setGuardianName(data.student.guardianName ?? "");
    setGuardianPhone(data.student.guardianPhone ?? "");
    setGuardianRelation(data.student.guardianRelation ?? "");
    setLanguage(data.student.language || "English");
    setEditing(true);
    setSavedMsg(null);
  };

  const handleToggleNotif = async () => {
    const next = !notifChecked;
    if (next && typeof window !== "undefined" && "Notification" in window) {
      const perm = await window.Notification.requestPermission();
      if (perm === "granted") {
        setNotifChecked(true);
        updateMutation.mutate({ notificationsEnabled: true });
        playCalendarChime();
        new window.Notification("DevSamp Coaching", {
          body: "Notifications with sound are now active for your account.",
          icon: "/icon-192.png",
          silent: false,
        });
        setNotifStatus("Notifications with sound enabled & saved!");
        return;
      }
      setNotifStatus("Browser permission declined — enable it in site settings.");
      return;
    }
    setNotifChecked(next);
    updateMutation.mutate({ notificationsEnabled: next });
    if (next) playCalendarChime();
    setNotifStatus(next ? "Notifications enabled & saved." : "Notifications paused & saved.");
  };

  const handleSendEmailOtp = async () => {
    setEmailMsg(null);
    const cleaned = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setEmailMsg("Enter a valid email address.");
      return;
    }
    setEmailBusy(true);
    try {
      await webApi("/api/v1/auth/send-email-otp", {
        method: "POST",
        body: JSON.stringify({ email: cleaned, purpose: "verify_email" }),
      });
      setEmailInput(cleaned);
      setEmailStep("otp");
      setEmailMsg(`6-digit OTP sent to ${cleaned}. Check your inbox!`);
    } catch (err) {
      setEmailMsg(err instanceof Error ? err.message : "Could not send email OTP.");
    } finally {
      setEmailBusy(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    setEmailMsg(null);
    const code = otpInput.replace(/\D/g, "");
    if (code.length !== 6) {
      setEmailMsg("Enter the 6-digit OTP code.");
      return;
    }
    setEmailBusy(true);
    try {
      await webApi("/api/v1/auth/verify-email-otp", {
        method: "POST",
        body: JSON.stringify({ email: emailInput, otpCode: code }),
      });
      await webApi("/api/v1/student/profile", {
        method: "PATCH",
        body: JSON.stringify({ email: emailInput }),
      });
      setEmailModal(false);
      setEmailStep("input");
      setOtpInput("");
      setSavedMsg(`Email ${emailInput} verified & linked to your account!`);
      void qc.invalidateQueries({ queryKey: ["web-account-profile"] });
    } catch (err) {
      setEmailMsg(err instanceof Error ? err.message : "Invalid or expired OTP.");
    } finally {
      setEmailBusy(false);
    }
  };

  const s = data?.student;
  const enrolledCount = enrollmentsQuery.data?.length ?? 0;
  const hasVerifiedEmail = Boolean(s?.email) && !s!.email.endsWith("@pending.devsamp.local");

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F8FF] text-slate-900">
      <PublicHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Account</h1>
            <p className="text-sm text-slate-500">
              Manage your profile, email OTP linking, and notification preferences
            </p>
          </div>
          {s ? (
            <button
              type="button"
              onClick={startEdit}
              className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-[#1D4ED8] shadow-2xs transition-colors hover:bg-[#EFF6FF]"
            >
              Edit Profile
            </button>
          ) : null}
        </div>

        {savedMsg ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            <span>{savedMsg}</span>
          </div>
        ) : null}

        {isLoading || !s ? (
          <div className="h-56 animate-pulse rounded-2xl bg-white" />
        ) : (
          <>
            {/* Colorful Blue Gradient Account Hero Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#1D4ED8] via-[#2563EB] to-[#0EA5E9] p-6 text-white shadow-md shadow-blue-500/15">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-2 shadow-sm">
                    <img src="/brand/logo-symbol.png" alt="DevSamp" className="h-8 w-auto" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{s.fullName}</h2>
                    <p className="text-xs text-blue-100">
                      {s.rollNumber ?? "Student Account"} ·{" "}
                      {enrolledCount > 0
                        ? `${enrolledCount} Enrolled Course(s)`
                        : "Ready to Enroll"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    webSession.clear();
                    qc.clear();
                    router.replace("/login");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-white/20 pt-4 text-xs text-blue-50 sm:grid-cols-3">
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5" /> {s.phone ?? "No phone linked"}
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5" />{" "}
                  {hasVerifiedEmail ? s.email : "Email not linked yet"}
                </p>
                <p className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5" /> Guardian:{" "}
                  {s.guardianName
                    ? `${s.guardianName} (${s.guardianRelation || "Parent"})`
                    : "Optional"}
                </p>
              </div>
            </div>

            {/* Course Status Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-2xs">
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {enrolledCount > 0
                      ? `Enrolled in ${enrolledCount} batch${enrolledCount > 1 ? "es" : ""}`
                      : "First of all, buy a course"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {enrolledCount > 0
                      ? "Open your learning dashboard for classes, notes, and tests."
                      : "Browse & enroll in a batch to unlock your full learning dashboard."}
                  </p>
                </div>
              </div>
              <Link
                href={
                  enrolledCount === 0
                    ? "/courses"
                    : enrolledCount > 1
                      ? "/select-course"
                      : "/dashboard"
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                <span>{enrolledCount > 0 ? "Open Dashboard" : "Browse Courses"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Inline Edit Form */}
            {editing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateMutation.mutate({
                    fullName: fullName.trim() || s.fullName,
                    phone: phone.trim(),
                    guardianName: guardianName.trim(),
                    guardianPhone: guardianPhone.trim(),
                    guardianRelation: guardianRelation.trim(),
                    language,
                  });
                }}
                className="space-y-4 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm"
              >
                <h3 className="text-base font-bold text-slate-900">
                  Edit Account &amp; Guardian Details
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full name"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone (+91 ...)"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                  <input
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="Guardian name (optional)"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                  <input
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    placeholder="Guardian phone (optional)"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                  <input
                    value={guardianRelation}
                    onChange={(e) => setGuardianRelation(e.target.value)}
                    placeholder="Relation (Father / Mother / Guardian)"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                  </select>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
                  >
                    {updateMutation.isPending ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            ) : null}

            {/* Notifications + Email OTP Linking */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-2xs">
                <label className="flex cursor-pointer items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                      <Bell className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">Allow Push Notifications</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Get class, test &amp; fee reminders with sound.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifChecked}
                    onChange={() => void handleToggleNotif()}
                    className="mt-1 h-5 w-5 rounded border-blue-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                </label>
                {notifChecked ? (
                  <button
                    type="button"
                    onClick={() => {
                      playCalendarChime();
                      setNotifStatus("Sound reminder tested!");
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-[#1D4ED8]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Test Sound &amp; Alert
                  </button>
                ) : null}
                {notifStatus ? (
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    {notifStatus}
                  </p>
                ) : null}
              </div>

              <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-2xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                      <Mail className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {hasVerifiedEmail
                          ? "Change / Verify Email (OTP)"
                          : "Add & Verify Email (OTP)"}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {hasVerifiedEmail ? s.email : "Link your email for email OTP login"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailModal((v) => !v);
                      setEmailMsg(null);
                    }}
                    className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700 hover:bg-violet-100"
                  >
                    {emailModal ? "Close" : hasVerifiedEmail ? "Update" : "Verify"}
                  </button>
                </div>

                {emailModal ? (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                    {emailStep === "input" ? (
                      <div className="flex gap-2">
                        <input
                          type="email"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          placeholder="you@gmail.com"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#2563EB] focus:bg-white"
                        />
                        <button
                          type="button"
                          disabled={emailBusy}
                          onClick={() => void handleSendEmailOtp()}
                          className="shrink-0 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-bold text-white"
                        >
                          {emailBusy ? "Sending..." : "Send OTP"}
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          value={otpInput}
                          onChange={(e) =>
                            setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                          placeholder="6-digit OTP"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold tracking-widest outline-none focus:border-[#2563EB] focus:bg-white"
                        />
                        <button
                          type="button"
                          disabled={emailBusy}
                          onClick={() => void handleVerifyEmailOtp()}
                          className="shrink-0 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white"
                        >
                          {emailBusy ? "Verifying..." : "Verify"}
                        </button>
                      </div>
                    )}
                    {emailMsg ? (
                      <p className="text-xs font-medium text-[#1D4ED8]">{emailMsg}</p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white px-6 py-4">
              <div className="flex items-center gap-3">
                <HelpCircle className="h-5 w-5 text-emerald-600" />
                <span className="text-sm font-semibold text-slate-800">
                  Need help with enrollment or payments?
                </span>
              </div>
              <Link href="/#faqs" className="text-xs font-bold text-[#2563EB] hover:underline">
                View FAQs →
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
