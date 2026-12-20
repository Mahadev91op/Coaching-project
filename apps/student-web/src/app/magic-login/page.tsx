"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { webApi, webSession } from "@/lib/api";

interface MagicLoginResponse {
  user: { id: string; fullName: string; email: string };
  enrolledCoursesCount: number;
  defaultCourseId: string | null;
}

function MagicLoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token")?.trim() ?? "";
  const [status, setStatus] = useState<"loading" | "error">("loading");
  const [message, setMessage] = useState("Signing you in automatically...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing auto-login token. Please sign in normally.");
      return;
    }

    // Attempt to open the installed DevSamp Mobile App first via deep link
    try {
      const appUrl = `devsamp-coaching://magic-login?token=${encodeURIComponent(token)}`;
      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = appUrl;
      document.body.appendChild(iframe);
      setTimeout(() => iframe.remove(), 1200);
    } catch {
      // ignore deep link errors on desktop browsers
    }

    let cancelled = false;
    void (async () => {
      try {
        const res = await webApi<MagicLoginResponse>("/api/v1/auth/magic-login", {
          method: "POST",
          body: JSON.stringify({ token }),
        });
        if (cancelled) return;
        webSession.setUserId(res.user.id);
        if (res.defaultCourseId) {
          webSession.setCourseId(res.defaultCourseId);
        }
        router.replace(res.enrolledCoursesCount > 0 ? "/dashboard" : "/courses");
      } catch (err) {
        if (cancelled) return;
        setStatus("error");
        setMessage(
          err instanceof Error ? err.message : "This auto-login link is invalid or expired.",
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">DevSamp Student Auto-Login</h1>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        {status === "loading" ? (
          <div className="mx-auto mt-5 h-7 w-7 animate-spin rounded-full border-2 border-[#155EEF] border-t-transparent" />
        ) : (
          <Link
            href="/login"
            className="mt-5 inline-block rounded-xl bg-[#155EEF] px-5 py-2.5 text-xs font-bold text-white"
          >
            Go to Student Login
          </Link>
        )}
      </div>
    </div>
  );
}

export default function MagicLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
          Signing you in...
        </div>
      }
    >
      <MagicLoginContent />
    </Suspense>
  );
}
