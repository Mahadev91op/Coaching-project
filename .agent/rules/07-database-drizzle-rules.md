# 07 — Database & Drizzle Rules

1. Target **PostgreSQL** (Neon-compatible) via **Drizzle ORM** in `@devsamp/database`.
2. **Every tenant-owned table MUST include a non-null indexed `tenant_id` column** referencing `tenants.id`.
3. Use UUID primary keys (`id`) by default and include `created_at` / `updated_at` timestamps in UTC (`timestamptz`).
4. Use **soft deletion** (`deleted_at`) where auditability or accidental-delete recovery matters (e.g., students, courses, fee records); otherwise use explicit status fields.
5. Scope unique constraints by tenant (e.g., `UNIQUE (tenant_id, email)` or `UNIQUE (tenant_id, roll_number)`), never globally unless the attribute is truly platform-global.
6. Always run multi-step writes (e.g., fee payment + receipt + ledger update) inside a database **transaction**.
7. Never interpolate untrusted values into raw SQL; use Drizzle query builders and parameterized queries exclusively.
8. Manage schema changes strictly through **versioned Drizzle migrations** reviewed before applying. Never edit already-applied migrations.
