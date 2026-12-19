"use client";

import React, { useState } from "react";
import { Star } from "lucide-react";

export interface StarRatingProps {
  value: number;
  maxStars?: number;
  interactive?: boolean;
  size?: "sm" | "md" | "lg";
  onChange?: (rating: number) => void;
}

const SIZE_MAP = {
  sm: "h-3.5 w-3.5",
  md: "h-5 w-5",
  lg: "h-7 w-7",
};

/**
 * Reusable, accessible 5-star rating component.
 * Supports both read-only display and interactive hover/click selection.
 */
export function StarRating({
  value,
  maxStars = 5,
  interactive = false,
  size = "sm",
  onChange,
}: StarRatingProps) {
  const [hovered, setHovered] = useState(0);
  const activeCount = hovered || value;
  const iconClass = SIZE_MAP[size];

  return (
    <div
      className="inline-flex items-center gap-1"
      role={interactive ? "radiogroup" : undefined}
      aria-label={interactive ? "Select star rating" : `Rated ${value} out of ${maxStars}`}
    >
      {Array.from({ length: maxStars }, (_, i) => i + 1).map((star) => {
        const filled = star <= activeCount;
        if (!interactive) {
          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled ? "fill-amber-400 text-amber-400" : "text-slate-300"
              }`}
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => onChange?.(star)}
            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
            className="rounded-lg p-1 transition-transform duration-150 hover:scale-125 active:scale-95"
          >
            <Star
              className={`${iconClass} transition-colors ${
                filled ? "animate-star-pop fill-amber-400 text-amber-400" : "text-slate-300"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
