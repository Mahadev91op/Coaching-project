"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { StarRating } from "./StarRating";

export interface PublicCourseSummary {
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
  totalLessons: number;
}

/**
 * Reusable Course Card for public catalog and homepage sections.
 */
export function CourseCard({ course }: { course: PublicCourseSummary }) {
  const numericRating = Number.parseFloat(course.rating) || 4.8;

  return (
    <Link
      href={`/courses/${course.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xs transition-all duration-250 hover:-translate-y-1.5 hover:border-[#2563EB] hover:shadow-xl hover:shadow-blue-900/5"
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : null}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] shadow-xs">
          {course.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="line-clamp-2 text-base font-bold text-slate-900 group-hover:text-[#2563EB]">
            {course.title}
          </h3>
          <p className="mt-1 text-xs font-medium text-slate-500">{course.instructorName}</p>
          <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600">
              <StarRating value={Math.round(numericRating)} size="sm" />
              <span>{course.rating}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {course.studentsCount.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-slate-900">
              ₹{course.priceInr.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-slate-400 line-through">
              ₹{course.originalPriceInr.toLocaleString("en-IN")}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] transition-colors group-hover:bg-[#2563EB] group-hover:text-white">
            Details <ArrowRight className="h-3 w-3" />
          </span>
        </div>
      </div>
    </Link>
  );
}
