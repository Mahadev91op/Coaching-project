# Database Conventions

> **STATUS: PLANNED — Conventions to enforce once schema implementation begins.**

| Concern            | Convention                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| Table naming       | `snake_case`, plural (e.g., `students`, `fee_invoices`, `audit_logs`)                            |
| Column naming      | `snake_case` (mapped cleanly to `camelCase` in TypeScript)                                       |
| Primary keys       | `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`                                                  |
| Foreign keys       | `<singular>_id UUID NOT NULL REFERENCES <table>(id)` with explicit `ON DELETE` strategy          |
| Tenant scoping     | `tenant_id UUID NOT NULL REFERENCES tenants(id)` on every tenant-owned table                     |
| Timestamps         | `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` |
| Soft deletion      | `deleted_at TIMESTAMPTZ NULL` where historical retention/auditability matters                    |
| Unique constraints | Scoped by `tenant_id` (e.g., `UNIQUE (tenant_id, roll_number)`)                                  |
| Indexing           | Index every FK, every `tenant_id`, and composite hot query paths `(tenant_id, <filter>)`         |
| Money              | Store integer minor units (e.g., paise) + explicit currency code (`INR`), never floating-point   |
| Migrations         | Timestamped/sequential files (e.g., `0001_initial_tenants.sql`), never edited after apply        |
| Transactions       | Required for multi-table financial, enrolment, or membership writes                              |
