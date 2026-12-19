import { sql } from "drizzle-orm";
import { createDbClient } from "./client.js";

/**
 * Adds production-grade composite multi-tenant indexes for high-scale queries
 * and prevents duplicate enrollments at the PostgreSQL database level.
 */
async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
  const db = createDbClient(databaseUrl);

  const statements = [
    `CREATE UNIQUE INDEX IF NOT EXISTS enrollments_tenant_student_course_uq ON enrollments (tenant_id, student_id, course_id)`,
    `CREATE INDEX IF NOT EXISTS enrollments_tenant_student_enrolled_idx ON enrollments (tenant_id, student_id, enrolled_at DESC)`,
    `CREATE INDEX IF NOT EXISTS courses_tenant_category_idx ON courses (tenant_id, category)`,
    `CREATE INDEX IF NOT EXISTS lessons_tenant_course_order_idx ON lessons (tenant_id, course_id, sort_order)`,
    `CREATE INDEX IF NOT EXISTS live_classes_tenant_course_status_idx ON live_classes (tenant_id, course_id, status)`,
    `CREATE INDEX IF NOT EXISTS assignments_tenant_course_status_idx ON assignments (tenant_id, course_id, status)`,
    `CREATE INDEX IF NOT EXISTS users_tenant_email_idx ON users (tenant_id, email)`,
    `CREATE INDEX IF NOT EXISTS users_tenant_phone_idx ON users (tenant_id, phone)`,
    `CREATE INDEX IF NOT EXISTS notifications_tenant_read_created_idx ON notifications (tenant_id, is_read, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS doubts_tenant_student_created_idx ON doubts (tenant_id, student_id, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS attendance_tenant_student_idx ON attendance_records (tenant_id, student_id)`,
    `CREATE INDEX IF NOT EXISTS fee_invoices_tenant_student_status_idx ON fee_invoices (tenant_id, student_id, status)`,
    `CREATE INDEX IF NOT EXISTS support_tickets_tenant_student_created_idx ON support_tickets (tenant_id, student_id, created_at DESC)`,
  ];

  for (const stmt of statements) {
    await db.execute(sql.raw(stmt));
  }

  console.info(`Applied ${statements.length} production multi-tenant indexes on Neon PostgreSQL.`);
}

main().catch((err) => {
  console.error("Index migration failed:", err);
  process.exit(1);
});
