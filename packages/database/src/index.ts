/**
 * Database package foundation (PostgreSQL + Drizzle ORM, Neon-compatible).
 *
 * Server-only package: only apps/api may import this package.
 */

export { createDbClient, type DatabaseClient } from "./client.js";
export * as schema from "./schema/index.js";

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
