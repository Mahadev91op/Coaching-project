# Database Architecture

> **STATUS: PLANNED — No production tables or migrations exist yet.**

## Overview

- **Engine:** PostgreSQL (Neon-compatible serverless/pooled architecture).
- **ORM & Migrations:** Drizzle ORM (`@devsamp/database`) with versioned SQL migrations in `apps/api/drizzle/`.
- **Tenancy Strategy:** Shared database, shared schema with mandatory `tenant_id` scoping on all tenant-owned tables (and optional RLS defense in depth).

## Planned Database Domains

- **Identity & Access:** `users`, `accounts`, `sessions`, `tenants`, `memberships`, `roles`, `permissions`
- **Organization:** `institutes`, `branches`, `tenant_settings`, `tenant_branding`
- **People:** `students`, `parents`, `teachers`, `staff`
- **Academics:** `courses`, `subjects`, `chapters`, `lessons`, `batches`, `enrolments`, `timetables`
- **Operations & Learning:** `attendance`, `assignments`, `submissions`, `live_classes`, `learning_materials`
- **Assessments:** `tests`, `questions`, `results`
- **Finance:** `fees`, `payments`, `expenses`
- **System:** `notifications`, `certificates`, `support_tickets`, `audit_logs`

## Architectural Rules

- Database connections live exclusively inside server-side code (`apps/api` + `@devsamp/database`).
- Binary files (PDFs, images, receipts) are **never** stored as blobs in PostgreSQL; store metadata and Cloudflare R2 object keys instead.
- Connection pooling (`DATABASE_URL`) is used at runtime; direct connections (`DATABASE_DIRECT_URL`) are used for migrations.
