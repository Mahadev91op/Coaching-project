"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Star } from "lucide-react";
import { StarRating } from "@/components/ui/StarRating";
import type { PublicCourseSummary } from "@/components/ui/CourseCard";
import { webApi } from "@/lib/api";

export interface ReviewItem {
  id: string;
  reviewerName: string;
  courseTitle: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReviewsPayload {
  averageRating: number;
  totalCount: number;
  reviews: ReviewItem[];
}

export function ReviewsSection({
  courses,
  reviewsData,
  isLoading,
}: {
  courses: PublicCourseSummary[];
  reviewsData?: ReviewsPayload;
  isLoading: boolean;
}) {
  const qc = useQueryClient();
  const [selectedStars, setSelectedStars] = useState(5);
  const [reviewerName, setReviewerName] = useState("");
  const [reviewCourse, setReviewCourse] = useState("DevSamp Coaching");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const submitReview = useMutation({
    mutationFn: () =>
      webApi<ReviewItem>("/api/v1/explore/reviews", {
        method: "POST",
        body: JSON.stringify({
          reviewerName: reviewerName.trim(),
          courseTitle: reviewCourse,
          rating: selectedStars,
          comment: reviewComment.trim(),
        }),
      }),
    onSuccess: () => {
      setReviewerName("");
      setReviewComment("");
      setReviewError(null);
      setReviewSuccess("Thank you! Your rating & review has been published.");
      void qc.invalidateQueries({ queryKey: ["web-public-reviews"] });
    },
    onError: (err) => {
      setReviewSuccess(null);
      setReviewError(err instanceof Error ? err.message : "Could not submit review.");
    },
  });

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(null);
    if (reviewerName.trim().length < 2) {
      setReviewError("Please enter your name (at least 2 characters).");
      return;
    }
    if (reviewComment.trim().length < 5) {
      setReviewError("Please write a short review (at least 5 characters).");
      return;
    }
    submitReview.mutate();
  };

  return (
    <section
      id="reviews"
      className="border-y border-blue-100 bg-[radial-gradient(circle_at_top_left,_#DBEAFE_0%,_#EFF6FF_48%,_#FFFFFF_100%)] py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                Student Ratings &amp; Reviews
              </span>
              <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                Rate your DevSamp experience
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Click the stars below to leave a live rating — saved directly to our database.
              </p>
            </div>

            <div className="flex items-center gap-5 rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
              <div>
                <p className="text-4xl font-extrabold text-amber-500">
                  {reviewsData?.averageRating ?? 4.9}
                </p>
                <p className="text-xs text-slate-500">out of 5.0</p>
              </div>
              <div className="h-10 w-px bg-slate-200" />
              <div>
                <StarRating value={Math.round(reviewsData?.averageRating ?? 5)} size="md" />
                <p className="mt-1 text-xs font-medium text-slate-700">
                  Based on {reviewsData?.totalCount ?? 3} verified student reviews
                </p>
              </div>
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="space-y-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Tap to rate ({selectedStars} / 5)
                </label>
                <div className="mt-2">
                  <StarRating
                    value={selectedStars}
                    interactive
                    size="lg"
                    onChange={setSelectedStars}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Your Name</label>
                  <input
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="e.g. Aarav Mehta"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Course / Batch</label>
                  <select
                    value={reviewCourse}
                    onChange={(e) => setReviewCourse(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white"
                  >
                    <option value="DevSamp Coaching">DevSamp Coaching</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Your Review</label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with classes, notes, or mentors..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#2563EB] focus:bg-white"
                />
              </div>

              {reviewError ? (
                <p className="text-xs font-semibold text-rose-600">{reviewError}</p>
              ) : null}
              {reviewSuccess ? (
                <p className="text-xs font-semibold text-emerald-600">{reviewSuccess}</p>
              ) : null}

              <button
                type="submit"
                disabled={submitReview.isPending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.98] disabled:opacity-60"
              >
                <span>
                  {submitReview.isPending ? "Submitting..." : "Submit Rating & Review"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-32 animate-pulse rounded-2xl bg-white" />
                ))}
              </div>
            ) : (
              (reviewsData?.reviews ?? []).slice(0, 6).map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs transition-all duration-200 hover:border-[#2563EB] hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#0EA5E9] text-sm font-bold text-white">
                        {rev.reviewerName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{rev.reviewerName}</p>
                        <p className="text-xs font-medium text-[#2563EB]">{rev.courseTitle}</p>
                      </div>
                    </div>
                    <div className="rounded-full bg-amber-50 px-2.5 py-1">
                      <StarRating value={rev.rating} size="sm" />
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
