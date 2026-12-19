"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    category: "Courses",
    q: "Can I browse courses and syllabi before signing in?",
    a: "Yes! Every program, instructor profile, and chapter-wise curriculum is publicly viewable. You only sign in with OTP when you are ready to enroll.",
  },
  {
    category: "Courses",
    q: "Can I enroll in multiple courses under one account?",
    a: "Yes — you can purchase multiple batches and switch between their dedicated learning dashboards anytime from your profile or course selector.",
  },
  {
    category: "Account",
    q: "Do I get access on both the website and mobile app?",
    a: "Yes! Sign in with the exact same phone number or email on both Web and Android/iOS — your enrollments, tests, notes, and progress stay 100% synced.",
  },
  {
    category: "Payments",
    q: "How do fee receipts and Razorpay enrollment work?",
    a: "Once your payment is verified, your batch unlocks immediately and downloadable fee receipts appear in the Fees & Receipts tab.",
  },
  {
    category: "Account",
    q: "Will I stay logged in on my browser and phone?",
    a: "Yes, sessions persist automatically across reloads and app restarts until you explicitly tap Sign out.",
  },
];

export function FaqSection() {
  const [faqCategory, setFaqCategory] = useState("All");
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const filteredFaqs = useMemo(
    () => (faqCategory === "All" ? FAQS : FAQS.filter((item) => item.category === faqCategory)),
    [faqCategory],
  );

  return (
    <section id="faqs" className="bg-white py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
            Got Questions?
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {["All", "Courses", "Payments", "Account"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setFaqCategory(cat);
                  setOpenFaqIndex(0);
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  faqCategory === cat
                    ? "bg-[#2563EB] text-white shadow-sm"
                    : "border border-blue-100 bg-[#F8FBFF] text-slate-600 hover:bg-[#EFF6FF]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 space-y-3">
          {filteredFaqs.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={item.q}
                className={`overflow-hidden rounded-2xl border transition-all duration-200 ${
                  isOpen
                    ? "border-[#2563EB] bg-[#F8FBFF] shadow-sm"
                    : "border-slate-200 bg-white hover:border-blue-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                >
                  <span className="text-sm font-bold text-slate-900">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#2563EB] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen ? (
                  <div className="border-t border-blue-100 px-6 py-4 text-sm leading-relaxed text-slate-600 animate-fade-up">
                    {item.a}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
