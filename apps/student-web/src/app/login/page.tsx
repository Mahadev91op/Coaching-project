"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Mail, Phone, ShieldCheck } from "lucide-react";
import { webApi, webSession } from "@/lib/api";

export default function WebLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [method, setMethod] = useState<"phone" | "email">("phone");
  const [step, setStep] = useState<"input" | "otp">("input");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [matchedUserId, setMatchedUserId] = useState<string | null>(null);
  const [demoOtp, setDemoOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");

  useEffect(() => {
    if (webSession.getUserId()) {
      const pendingCourse = webSession.consumePendingCourseId();
      router.replace(pendingCourse ? `/courses/${pendingCourse}` : "/dashboard");
    }
  }, [router]);

  const rawDigits = phone.replace(/\D/g, "");
  const cleanDigits =
    rawDigits.length > 10 && rawDigits.startsWith("91")
      ? rawDigits.slice(2, 12)
      : rawDigits.slice(0, 10);
  const phoneValid = /^[6-9]\d{9}$/.test(cleanDigits) && !/^(\d)\1{9}$/.test(cleanDigits);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim().toLowerCase());

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBanner(null);

    if (mode === "signup" && fullName.trim().length < 2) {
      setError("Enter your full name (at least 2 characters).");
      return;
    }
    if (method === "phone" && !phoneValid) {
      setError("Enter a valid 10-digit Indian mobile number (starts with 6–9).");
      return;
    }
    if (method === "email" && !emailValid) {
      setError("Enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const payload =
        method === "phone" ? { phone: cleanDigits } : { email: email.trim().toLowerCase() };
      const check = await webApi<{ exists: boolean; user: { id: string } | null }>(
        "/api/v1/auth/check-account",
        { method: "POST", body: JSON.stringify(payload) },
      );

      if (mode === "signin" && !check.exists) {
        setMode("signup");
        setBanner("Not registered yet — enter your name below to create your account!");
        return;
      }
      if (mode === "signup" && check.exists) {
        setMatchedUserId(check.user?.id ?? null);
        setMode("signin");
        setBanner("Already registered! Switched to Sign in — tap Continue for OTP.");
        return;
      }

      setMatchedUserId(check.user?.id ?? null);
      if (method === "email") {
        await webApi("/api/v1/auth/send-email-otp", {
          method: "POST",
          body: JSON.stringify({ email: email.trim().toLowerCase(), purpose: "auth" }),
        });
        setDemoOtp("");
      } else {
        setDemoOtp(String(Math.floor(100000 + Math.random() * 900000)));
      }
      setOtpInput("");
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect to API.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedOtp = otpInput.replace(/\D/g, "");
    if (cleanedOtp.length !== 6) {
      setError("Enter the 6-digit OTP code.");
      return;
    }

    setLoading(true);
    try {
      if (method === "email") {
        await webApi("/api/v1/auth/verify-email-otp", {
          method: "POST",
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            otpCode: cleanedOtp,
          }),
        });
      } else if (cleanedOtp !== demoOtp) {
        setError("Incorrect OTP. Check the demo code shown above.");
        setLoading(false);
        return;
      }

      if (mode === "signup") {
        const created = await webApi<{ id: string }>("/api/v1/auth/register", {
          method: "POST",
          body: JSON.stringify({
            fullName: fullName.trim(),
            ...(method === "phone"
              ? { phone: cleanDigits }
              : { email: email.trim().toLowerCase() }),
          }),
        });
        webSession.setCourseId(null);
        webSession.setUserId(created.id);
      } else if (matchedUserId) {
        webSession.setCourseId(null);
        webSession.setUserId(matchedUserId);
      }

      const pendingCourse = webSession.consumePendingCourseId();
      if (pendingCourse) {
        router.push(`/courses/${pendingCourse}`);
        return;
      }

      try {
        const enrollments = await webApi<Array<{ courseId: string }>>(
          "/api/v1/student/enrollments",
        );
        if (enrollments.length === 0) {
          router.push("/courses");
        } else if (enrollments.length === 1 && enrollments[0]) {
          webSession.setCourseId(enrollments[0].courseId);
          router.push("/dashboard");
        } else {
          router.push("/select-course");
        }
      } catch {
        router.push("/dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#EEF2F7] px-4 py-12">
      <div className="w-full max-w-md space-y-6 animate-fade-up">
        <div className="text-center">
          <Link href="/" className="inline-block">
            <Image
              src="/brand/logo-horizontal.png"
              alt="DevSamp"
              width={176}
              height={40}
              className="mx-auto h-10 w-auto"
            />
          </Link>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            {step === "otp"
              ? "Verify your OTP"
              : mode === "signin"
                ? "Sign in to DevSamp"
                : "Create your account"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Passwordless Mobile &amp; Email OTP authentication
          </p>
        </div>

        {banner ? (
          <div className="rounded-xl border border-blue-200 bg-[#EFF4FF] p-3.5 text-xs font-semibold text-[#155EEF]">
            {banner}
          </div>
        ) : null}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {step === "input" ? (
            <form onSubmit={(e) => void handleContinue(e)} className="space-y-4">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
                {(["signin", "signup"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMode(m);
                      setError(null);
                      setBanner(null);
                    }}
                    className={`rounded-lg py-2 text-xs font-bold transition-all ${
                      mode === m ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                    }`}
                  >
                    {m === "signin" ? "Sign in" : "Sign up"}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMethod("phone")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold ${
                    method === "phone"
                      ? "border-blue-200 bg-[#EFF4FF] text-[#155EEF]"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" /> Mobile OTP
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("email")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold ${
                    method === "email"
                      ? "border-blue-200 bg-[#EFF4FF] text-[#155EEF]"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" /> Email OTP
                </button>
              </div>

              {mode === "signup" ? (
                <div>
                  <label className="text-xs font-semibold text-slate-700">Full name</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Mehta"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#155EEF] focus:bg-white"
                  />
                </div>
              ) : null}

              {method === "phone" ? (
                <div>
                  <label className="text-xs font-semibold text-slate-700">Mobile number</label>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-[#155EEF] focus-within:bg-white">
                    <span className="rounded bg-white px-2 py-0.5 text-xs font-bold text-slate-700 shadow-2xs">
                      +91
                    </span>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="9876543210"
                      className="w-full bg-transparent text-sm outline-none"
                    />
                    {phoneValid ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : null}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-semibold text-slate-700">Email address</label>
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#155EEF] focus-within:bg-white"
                  />
                </div>
              )}

              {error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#155EEF] py-3 text-sm font-semibold text-white transition-all hover:bg-[#004EEB] active:scale-[0.98]"
              >
                <span>{loading ? "Checking..." : "Continue with OTP"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
              <div className="flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <ShieldCheck className="h-5 w-5 shrink-0 text-zinc-900" />
                {method === "email" ? (
                  <p className="text-xs text-slate-700">
                    We sent a 6-digit verification code to{" "}
                    <strong className="text-slate-900">{email.trim().toLowerCase()}</strong>. Check
                    your inbox!
                  </p>
                ) : (
                  <p className="text-xs text-slate-700">
                    Free Demo SMS OTP:{" "}
                    <strong className="tracking-widest text-slate-900">{demoOtp}</strong>
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Enter 6-digit OTP</label>
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="• • • • • •"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg font-bold tracking-[0.4em] outline-none focus:border-[#155EEF] focus:bg-white"
                />
              </div>

              {error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#155EEF] py-3 text-sm font-semibold text-white hover:bg-[#004EEB]"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>

              <button
                type="button"
                onClick={() => setStep("input")}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Change {method === "phone" ? "number" : "email"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
