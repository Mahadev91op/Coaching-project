"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle2, Mail, Phone, ShieldCheck, User, Volume2 } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { webApi } from "@/lib/api";

interface ProfilePayload {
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
    const notes = [
      { freq: 1046.5, start: 0, dur: 0.14 }, // C6
      { freq: 1318.5, start: 0.12, dur: 0.24 }, // E6 (Google Calendar style chime)
    ];
    for (const n of notes) {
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
    // ignore audio errors if autoplay policy blocks
  }
}

export default function WebProfilePage() {
  const qc = useQueryClient();
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [notifChecked, setNotifChecked] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["web-profile"],
    queryFn: () => webApi<ProfilePayload>("/api/v1/student/profile"),
  });

  useEffect(() => {
    if (typeof data?.student?.notificationsEnabled === "boolean") {
      setNotifChecked(data.student.notificationsEnabled);
    }
  }, [data?.student?.notificationsEnabled]);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [batchName, setBatchName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("");

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, string | boolean>) =>
      webApi("/api/v1/student/profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setSavedMsg("Profile saved to Neon PostgreSQL!");
      void qc.invalidateQueries({ queryKey: ["web-profile"] });
      void qc.invalidateQueries({ queryKey: ["web-dashboard"] });
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    const payload: Record<string, string | boolean> = {};
    if (fullName.trim()) payload.fullName = fullName.trim();
    if (phone.trim()) payload.phone = phone.trim();
    if (email.trim()) payload.email = email.trim().toLowerCase();
    if (batchName.trim()) payload.batchName = batchName.trim();
    if (guardianName.trim()) payload.guardianName = guardianName.trim();
    if (guardianPhone.trim()) payload.guardianPhone = guardianPhone.trim();
    if (guardianRelation.trim()) payload.guardianRelation = guardianRelation.trim();
    updateMutation.mutate(payload);
  };

  const triggerTestNotification = () => {
    playCalendarChime();
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      window.Notification.permission === "granted"
    ) {
      new window.Notification("DevSamp Coaching · Live Class Reminder", {
        body: "Your next batch session starts soon. Tap to open your dashboard.",
        icon: "/icon-192.png",
        silent: false,
      });
    }
    setNotifStatus("DevSamp notification with sound sent!");
  };

  const handleToggleNotif = async () => {
    const next = !notifChecked;
    if (next && typeof window !== "undefined" && "Notification" in window) {
      const perm = await window.Notification.requestPermission();
      if (perm === "granted") {
        setNotifChecked(true);
        updateMutation.mutate({ notificationsEnabled: true });
        triggerTestNotification();
        return;
      }
      setNotifStatus("Browser blocked notifications — allow them in browser site settings.");
      return;
    }
    setNotifChecked(next);
    updateMutation.mutate({ notificationsEnabled: next });
    if (next) {
      playCalendarChime();
      setNotifStatus("Notifications enabled & saved to your account.");
    } else {
      setNotifStatus("Notifications paused & saved.");
    }
  };

  const s = data?.student;
  const displayEmail =
    s?.email && !s.email.endsWith("@pending.devsamp.local") ? s.email : "Not added yet (optional)";

  return (
    <PortalShell
      title="Profile & Settings"
      subtitle="Manage student, guardian & notification preferences"
      studentName={s?.fullName}
      rollNumber={s?.rollNumber}
    >
      {s ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Hero + Notifications */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl bg-gradient-to-br from-[#1D4ED8] via-[#2563EB] to-[#0EA5E9] p-6 text-white shadow-md shadow-blue-500/15">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-2 shadow-sm">
                  <img src="/brand/logo-symbol.png" alt="DevSamp" className="h-8 w-auto" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">{s.fullName}</h2>
                  <p className="text-xs text-blue-100">
                    {s.rollNumber ?? "Student"} · {s.batchName ?? "Active Batch"}
                  </p>
                </div>
              </div>
              <div className="mt-5 space-y-2 border-t border-white/20 pt-4 text-xs text-blue-50">
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5" /> {s.phone ?? "No phone added"}
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5" /> {displayEmail}
                </p>
                <p className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5" /> Guardian:{" "}
                  {s.guardianName
                    ? `${s.guardianName} (${s.guardianRelation || "Parent"})`
                    : "Optional"}
                </p>
              </div>
            </div>

            {/* Branded Push Notification Allow Card */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs">
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-900">
                    <Bell className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-zinc-900">Allow Push Notifications</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Check to enable DevSamp sound reminders for classes, tests &amp; fees.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifChecked}
                  onChange={() => void handleToggleNotif()}
                  className="mt-1 h-5 w-5 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                />
              </label>
              {notifChecked ? (
                <button
                  type="button"
                  onClick={triggerTestNotification}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-100"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Test Sound &amp; Notification
                </button>
              ) : null}
              {notifStatus ? (
                <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  {notifStatus}
                </p>
              ) : null}
            </div>
          </div>

          {/* Right Edit Form */}
          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-7"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Edit Academic &amp; Guardian Details
              </h3>
              <p className="text-xs text-slate-500">
                Email and guardian details are optional — update anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={s.fullName}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Phone Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={s.phone ?? "+91 98765 43210"}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Email ID (Optional)</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={displayEmail}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Batch (Optional)</label>
                <input
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder={s.batchName ?? "CS Foundation — Batch A"}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Guardian Name (Optional)
                </label>
                <input
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder={s.guardianName ?? "Parent / Guardian name"}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Guardian Phone (Optional)
                </label>
                <input
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  placeholder={s.guardianPhone ?? "Parent mobile number"}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Relation (Optional)</label>
              <input
                value={guardianRelation}
                onChange={(e) => setGuardianRelation(e.target.value)}
                placeholder={s.guardianRelation ?? "Father / Mother / Guardian"}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={updateMutation.isPending}
                className="rounded-xl bg-[#155EEF] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-[#004EEB] active:scale-[0.98]"
              >
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
              {savedMsg ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" /> {savedMsg}
                </span>
              ) : null}
            </div>
          </form>
        </div>
      ) : null}
    </PortalShell>
  );
}
