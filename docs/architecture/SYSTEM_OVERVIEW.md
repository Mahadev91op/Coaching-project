# System Overview

**DevSamp Coaching Platform** is a multi-tenant Coaching Institute Management SaaS platform built as a TypeScript monorepo.

> **STATUS: Foundation scaffold only.** No product features, APIs, database schemas, or authentication flows are implemented yet.

## Problem & Product Model

Coaching institutes require a unified platform for academics, recorded and live learning, attendance, assessments, fees/payments, and administration. DevSamp owns and maintains one core platform shared across many institutes, with strict tenant isolation and per-institute branding.

## Core Applications

1. **Student Mobile App (`apps/mobile`)** — Android & iOS via Expo + React Native.
2. **Student Website (`apps/student-web`)** — Responsive Next.js App Router portal.
3. **Admin Website (`apps/admin-web`)** — Next.js App Router console for Owner, Admin, Coordinator, Teacher, Accountant, Receptionist, Counsellor, Branch Manager, and Support Staff roles.
4. **Backend API (`apps/api`)** — Centralized Node.js modular monolith powered by Hono, TypeScript, Zod, Drizzle ORM (planned), and Better Auth (planned).
