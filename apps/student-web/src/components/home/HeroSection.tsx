"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Award, BookOpen, PlayCircle } from "lucide-react";
import { webApi, webSession } from "@/lib/api";

export function HeroSection({
  averageRating,
  totalReviews,
}: {
  averageRating: number;
  totalReviews: number;
}) {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [openingDash, setOpeningDash] = useState(false);

  useEffect(() => {
    setIsLoggedIn(Boolean(webSession.getUserId()));
  }, []);

  const handleOpenDashboard = async () => {
    setOpeningDash(true);
    try {
      const enrolled = await webApi<Array<{ courseId: string }>>("/api/v1/student/enrollments");
      if (enrolled.length === 0) {
        router.push("/dashboard");
      } else if (enrolled.length === 1 && enrolled[0]) {
        webSession.setCourseId(enrolled[0].courseId);
        router.push("/dashboard");
      } else {
        router.push("/select-course");
      }
    } catch {
      router.push("/select-course");
    } finally {
      setOpeningDash(false);
    }
  };

  return (
    <section className="relative overflow-hidden border-b border-blue-100 bg-[radial-gradient(ellipse_at_top_right,_#DBEAFE_0%,_#EFF6FF_45%,_#FFFFFF_100%)]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-5 lg:col-span-6 animate-fade-up">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#1D4ED8] shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Admissions Open · 2026–27 Batches</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.12]">
            Structured coaching built for{" "}
            <span className="text-[#2563EB]">consistent academic mastery</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600">
            Join live interactive classes, crisp chapter-wise PDF notes, weekly mock tests, and
            1-on-1 mentor doubt sessions — synced seamlessly across Web &amp; Mobile.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/courses"
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
            >
              <span>Browse Programs</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            {isLoggedIn ? (
              <button
                type="button"
                disabled={openingDash}
                onClick={() => void handleOpenDashboard()}
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-6 py-3.5 text-sm font-semibold text-[#1D4ED8] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#EFF6FF] active:scale-[0.98]"
              >
                <span>{openingDash ? "Opening..." : "My Dashboard"}</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-6 py-3.5 text-sm font-semibold text-[#1D4ED8] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#EFF6FF] active:scale-[0.98]"
              >
                <span>Student Login</span>
              </Link>
            )}
          </div>

          <div className="mt-2 grid grid-cols-3 gap-6 border-t border-blue-100 pt-6 sm:max-w-lg">
            <div>
              <p className="text-2xl font-extrabold text-slate-900">6,200+</p>
              <p className="text-xs text-slate-500">Active learners</p>
            </div>
            <a href="#reviews" className="group block">
              <p className="text-2xl font-extrabold text-amber-500 transition-transform group-hover:scale-105">
                {averageRating} ★
              </p>
              <p className="text-xs text-slate-500 group-hover:text-[#2563EB]">
                {totalReviews}+ Student reviews
              </p>
            </a>
            <div>
              <p className="text-2xl font-extrabold text-[#2563EB]">100%</p>
              <p className="text-xs text-slate-500">Live + Recorded</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 animate-fade-up">
          <Link
            href="/courses"
            className="group block overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-xl shadow-blue-900/5 transition-all duration-300 hover:-translate-y-1 hover:border-blue-300"
          >
            <div className="relative overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=85"
                alt="Students collaborating at DevSamp Coaching"
                className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="grid grid-cols-3 gap-4 border-t border-blue-50 bg-gradient-to-r from-[#EFF6FF] via-white to-[#F0F9FF] p-5">
              <div className="flex items-center gap-2.5">
                <PlayCircle className="h-5 w-5 text-[#2563EB]" />
                <span className="text-xs font-semibold text-slate-800">HD Lessons</span>
              </div>
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-emerald-600" />
                <span className="text-xs font-semibold text-slate-800">PDF Notes</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Award className="h-5 w-5 text-amber-500" />
                <span className="text-xs font-semibold text-slate-800">Certificates</span>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
