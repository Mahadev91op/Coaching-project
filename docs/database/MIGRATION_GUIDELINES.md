# Migration Guidelines

> **STATUS: PLANNED — Drizzle migration workflow to be enabled when database schemas are added.**

## Core Rules

1. Generate migrations from `@devsamp/database` schema changes; inspect every SQL line before committing.
2. Never edit or delete a migration that has already been applied to any shared environment.
3. Prefer **expand-and-contract** zero-downtime migrations for destructive changes:
   - **Expand:** Add new nullable column or table; dual-write if needed.
   - **Migrate:** Backfill existing rows safely in batches.
   - **Contract:** Remove legacy column only in a subsequent release after code no longer references it.
4. Use `DATABASE_DIRECT_URL` (non-pooled connection) when running migrations against Neon/PostgreSQL.
5. Verify migrations against a local/staging copy with representative data before production execution.
6. Document rollback or forward-fix instructions for every high-risk migration.
