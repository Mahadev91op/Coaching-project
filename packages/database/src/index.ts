/**
 * Database package foundation (PostgreSQL + Drizzle ORM, Neon-compatible).
 *
 * STATUS: PLANNED — Production schema tables and DB client connection
 * will be added in the database implementation phase.
 * See docs/database/DATABASE_ARCHITECTURE.md and docs/database/DATABASE_CONVENTIONS.md.
 */

export const DATABASE_DIALECT = "postgresql" as const;

export const SCHEMA_MODULES = [
  "tenants",
  "users",
  "auth",
  "institutes",
  "branches",
  "academics",
  "attendance",
  "assessments",
  "finance",
  "notifications",
  "audit",
] as const;
