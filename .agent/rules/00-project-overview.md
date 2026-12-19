# 00 — Project Overview

- **Product:** DevSamp Coaching Platform (multi-tenant SaaS for coaching institutes).
- **Ownership:** DevSamp owns and operates the core codebase; multiple coaching institutes operate as isolated tenants.
- **Core tenant resources:** branding, logos, themes, profiles, students, teachers, staff, courses, batches, academic data, learning materials, recorded videos (YouTube Unlisted), live classes (YouTube Live), notes/PDFs (Google Drive links), tests, results, attendance, fees, payments (Razorpay), notifications, reports, and institute settings.
- **Applications:** `apps/student-web`, `apps/admin-web` (includes teacher & staff roles), `apps/mobile` (Expo Android/iOS), `apps/api` (modular monolith backend).
- **Rule:** Design every feature from day one for multiple institutes. Never hardcode single-institute assumptions, branding, or IDs.
- **Phase status:** Foundation scaffold only. Do not invent implemented features when writing docs or code.
