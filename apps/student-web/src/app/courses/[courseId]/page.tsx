"use client";

import React, { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Clock, ShieldCheck, Star, Users, X } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { QueryError } from "@/components/ui/QueryState";
import { webApi, webSession } from "@/lib/api";

interface DetailPayload {
  course: {
    id: string;
    title: string;
    instructorName: string;
    category: string;
    description: string;
    priceInr: number;
    originalPriceInr: number;
    thumbnailUrl: string | null;
    rating: string;
    studentsCount: number;
    isEnrolled: boolean;
  };
  lessons: Array<{
    id: string;
    chapterTitle: string;
    title: string;
    durationMinutes: number;
  }>;
}

export default function CourseDetailWebPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = use(params);
  const router = useRouter();
  const qc = useQueryClient();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("UPI (Razorpay Test)");
  const [successId, setSuccessId] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["web-course-detail", courseId],
    queryFn: () => webApi<DetailPayload>(`/api/v1/explore/courses/${courseId}`),
  });

  const buyMutation = useMutation({
    mutationFn: () =>
      webApi<{ enrollment: { razorpayPaymentId: string } }>("/api/v1/enrollments/purchase", {
        method: "POST",
        body: JSON.stringify({ courseId, paymentMethod }),
      }),
    onSuccess: (res) => {
      webSession.setCourseId(courseId);
      setSuccessId(res.enrollment.razorpayPaymentId);
      void qc.invalidateQueries({ queryKey: ["web-explore-courses"] });
      void qc.invalidateQueries({ queryKey: ["web-course-detail", courseId] });
      setTimeout(() => {
        setCheckoutOpen(false);
        router.push("/dashboard");
      }, 1100);
    },
  });

  const handleBuy = () => {
    if (!data) return;
    if (data.course.isEnrolled) {
      webSession.setCourseId(data.course.id);
      router.push("/dashboard");
      return;
    }
    if (!webSession.getUserId()) {
      webSession.setPendingCourseId(data.course.id);
      router.push("/login");
      return;
    }
    setCheckoutOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : isError || !data ? (
          <QueryError
            message={error instanceof Error ? error.message : "Course not found."}
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Content */}
            <div className="space-y-6 lg:col-span-8 animate-fade-up">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#0B162C]">
                {data.course.thumbnailUrl ? (
                  <img
                    src={data.course.thumbnailUrl}
                    alt={data.course.title}
                    className="h-64 w-full object-cover opacity-65 sm:h-72"
                  />
                ) : null}
                <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-[#0B162C] via-[#0B162C]/65 to-transparent p-6 sm:p-8">
                  <span className="w-fit rounded-full bg-[#155EEF] px-3 py-1 text-xs font-bold text-white">
                    {data.course.category}
                  </span>
                  <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                    {data.course.title}
                  </h1>
                  <p className="mt-1 text-sm font-medium text-blue-100">
                    {data.course.instructorName}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-slate-200">
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {data.course.rating} rating
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {data.course.studentsCount.toLocaleString("en-IN")} learners
                    </span>
                    <span>{data.lessons.length} lessons</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-bold text-slate-900">About this program</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {data.course.description}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-bold text-slate-900">Curriculum &amp; Syllabus</h2>
                <div className="mt-4 divide-y divide-slate-100">
                  {data.lessons.map((lesson, idx) => (
                    <div key={lesson.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF4FF] text-xs font-bold text-[#155EEF]">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-xs text-slate-500">{lesson.chapterTitle}</p>
                          <p className="text-sm font-semibold text-slate-900">{lesson.title}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        {lesson.durationMinutes}m
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Sticky Pricing Card */}
            <div className="lg:col-span-4">
              <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {data.course.isEnrolled ? "You are enrolled" : "Full Batch Access"}
                </p>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="text-3xl font-bold text-slate-900">
                    ₹{data.course.priceInr.toLocaleString("en-IN")}
                  </span>
                  <span className="text-sm text-slate-400 line-through">
                    ₹{data.course.originalPriceInr.toLocaleString("en-IN")}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Recorded HD video lessons + notes
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Weekly tests &amp; answer explanations
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Mobile app + Web portal access
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={handleBuy}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#155EEF] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#004EEB] active:scale-[0.98]"
                >
                  <span>{data.course.isEnrolled ? "Open Dashboard" : "Buy Now"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Razorpay Demo Checkout Modal */}
      {checkoutOpen && data ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#155EEF]" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">Razorpay Test Checkout</h3>
                  <p className="text-xs text-slate-500">Key: rzp_test_placeholder (Demo Mode)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">{data.course.title}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                ₹{data.course.priceInr.toLocaleString("en-IN")}
              </p>
            </div>

            {successId ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                <p className="mt-3 text-lg font-bold text-slate-900">Enrollment Confirmed!</p>
                <p className="mt-1 text-xs text-slate-500">Payment ID: {successId}</p>
                <p className="mt-1 text-xs text-slate-500">Opening your dashboard...</p>
              </div>
            ) : (
              <>
                <div className="mt-4 space-y-2">
                  {[
                    "UPI (Razorpay Test)",
                    "Card (Razorpay Test)",
                    "NetBanking (Razorpay Test)",
                  ].map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                        paymentMethod === pm
                          ? "border-[#155EEF] bg-[#EFF4FF] text-[#155EEF]"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>{pm}</span>
                      {paymentMethod === pm ? <CheckCircle2 className="h-4 w-4" /> : null}
                    </button>
                  ))}
                </div>

                {buyMutation.isError && (
                  <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {buyMutation.error instanceof Error
                      ? buyMutation.error.message
                      : "Enrollment failed. Please try again."}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => buyMutation.mutate()}
                  disabled={buyMutation.isPending}
                  className="mt-5 w-full rounded-xl bg-[#155EEF] py-3.5 text-sm font-bold text-white transition-all hover:bg-[#004EEB] active:scale-[0.98]"
                >
                  {buyMutation.isPending
                    ? "Processing demo payment..."
                    : `Pay ₹${data.course.priceInr.toLocaleString("en-IN")} (Test)`}
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
