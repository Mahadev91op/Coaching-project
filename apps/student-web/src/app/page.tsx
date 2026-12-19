"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { PublicHeader } from "@/components/PublicHeader";
import { FacultySection } from "@/components/home/FacultySection";
import { FaqSection } from "@/components/home/FaqSection";
import { FeaturedCoursesSection } from "@/components/home/FeaturedCoursesSection";
import { FeaturesSection } from "@/components/home/FeaturesSection";
import { HeroSection } from "@/components/home/HeroSection";
import { ReviewsSection, type ReviewsPayload } from "@/components/home/ReviewsSection";
import { SiteFooter } from "@/components/home/SiteFooter";
import type { PublicCourseSummary } from "@/components/ui/CourseCard";
import { webApi } from "@/lib/api";

export default function InstituteHomePage() {
  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ["web-public-courses"],
    queryFn: () => webApi<PublicCourseSummary[]>("/api/v1/explore/courses"),
  });

  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ["web-public-reviews"],
    queryFn: () => webApi<ReviewsPayload>("/api/v1/explore/reviews"),
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F8FF] text-slate-900">
      <PublicHeader />

      <main className="flex-1">
        <HeroSection
          averageRating={reviewsData?.averageRating ?? 4.9}
          totalReviews={reviewsData?.totalCount ?? 3}
        />
        <FeaturedCoursesSection courses={courses ?? []} isLoading={coursesLoading} />
        <FeaturesSection />
        <FacultySection />
        <ReviewsSection
          courses={courses ?? []}
          reviewsData={reviewsData}
          isLoading={reviewsLoading}
        />
        <FaqSection />
      </main>

      <SiteFooter />
    </div>
  );
}
