import { sql, eq } from "drizzle-orm";
import { createDbClient } from "./client.js";
import * as schema from "./schema/index.js";

/**
 * Idempotent migration & demo enrichment for course pricing + enrollments table.
 */
async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
  const db = createDbClient(databaseUrl);

  await db.execute(
    sql.raw(`ALTER TABLE courses ADD COLUMN IF NOT EXISTS price_inr integer NOT NULL DEFAULT 2499`),
  );
  await db.execute(
    sql.raw(
      `ALTER TABLE courses ADD COLUMN IF NOT EXISTS original_price_inr integer NOT NULL DEFAULT 4999`,
    ),
  );
  await db.execute(
    sql.raw(`ALTER TABLE courses ADD COLUMN IF NOT EXISTS rating text NOT NULL DEFAULT '4.8'`),
  );
  await db.execute(
    sql.raw(
      `ALTER TABLE courses ADD COLUMN IF NOT EXISTS students_count integer NOT NULL DEFAULT 1240`,
    ),
  );
  await db.execute(
    sql.raw(`
      CREATE TABLE IF NOT EXISTS enrollments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE cascade,
        student_id uuid NOT NULL REFERENCES users(id) ON DELETE cascade,
        course_id uuid NOT NULL REFERENCES courses(id) ON DELETE cascade,
        amount_inr integer NOT NULL,
        payment_provider text NOT NULL DEFAULT 'razorpay_demo',
        razorpay_order_id text NOT NULL,
        razorpay_payment_id text NOT NULL,
        payment_method text NOT NULL DEFAULT 'UPI (Test)',
        status text NOT NULL DEFAULT 'active',
        enrolled_at timestamptz NOT NULL DEFAULT now()
      )
    `),
  );

  // Update realistic varied prices for existing demo courses
  const [tenant] = await db.select().from(schema.tenants).limit(1);
  if (!tenant) throw new Error("No tenant found.");

  const allCourses = await db
    .select()
    .from(schema.courses)
    .where(eq(schema.courses.tenantId, tenant.id));

  for (const c of allCourses) {
    if (c.title.includes("Data Structures")) {
      await db
        .update(schema.courses)
        .set({ priceInr: 2499, originalPriceInr: 4999, rating: "4.9", studentsCount: 1840 })
        .where(eq(schema.courses.id, c.id));
    } else if (c.title.includes("Database")) {
      await db
        .update(schema.courses)
        .set({ priceInr: 1999, originalPriceInr: 3999, rating: "4.8", studentsCount: 1290 })
        .where(eq(schema.courses.id, c.id));
    } else if (c.title.includes("System Design")) {
      await db
        .update(schema.courses)
        .set({ priceInr: 2999, originalPriceInr: 5999, rating: "4.9", studentsCount: 980 })
        .where(eq(schema.courses.id, c.id));
    }
  }

  // Add a 4th flagship course if not yet present
  const hasFullStack = allCourses.some((c) => c.title.includes("Full-Stack"));
  if (!hasFullStack) {
    const [fsCourse] = await db
      .insert(schema.courses)
      .values({
        tenantId: tenant.id,
        title: "Full-Stack Next.js & TypeScript",
        instructorName: "Prof. Vikram Deshmukh",
        category: "Web Dev",
        description:
          "Build production multi-tenant SaaS apps with Next.js App Router, Drizzle ORM, API security, and deployment.",
        priceInr: 3499,
        originalPriceInr: 6999,
        rating: "4.9",
        studentsCount: 2150,
        progressPercent: 0,
        totalLessons: 3,
        completedLessons: 0,
        accentColor: "#7C3AED",
      })
      .returning();

    if (fsCourse) {
      await db.insert(schema.lessons).values([
        {
          tenantId: tenant.id,
          courseId: fsCourse.id,
          subjectName: "Web Dev",
          chapterTitle: "Chapter 1 · Architecture",
          title: "Next.js App Router & Server Components",
          durationMinutes: 36,
          videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          notesSummary: "RSC mental model, streaming, and route layouts.",
          sortOrder: 1,
        },
        {
          tenantId: tenant.id,
          courseId: fsCourse.id,
          subjectName: "Web Dev",
          chapterTitle: "Chapter 2 · Data Layer",
          title: "PostgreSQL & Drizzle Type-Safe Queries",
          durationMinutes: 41,
          videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          notesSummary: "Relational schema modeling and tenant-safe indexing.",
          sortOrder: 2,
        },
        {
          tenantId: tenant.id,
          courseId: fsCourse.id,
          subjectName: "Web Dev",
          chapterTitle: "Chapter 3 · Production",
          title: "Deployment, Caching & Security Headers",
          durationMinutes: 33,
          notesSummary: "Production checklist for Vercel + Render + Neon.",
          sortOrder: 3,
          isLocked: true,
        },
      ]);
    }
  }

  // Ensure demo Aarav Mehta has 1 active enrollment so returning users see Home directly
  const [aarav] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, "aarav.mehta@northbridge.edu"))
    .limit(1);

  if (aarav && allCourses[0]) {
    const existingEnrol = await db
      .select()
      .from(schema.enrollments)
      .where(eq(schema.enrollments.studentId, aarav.id));
    if (existingEnrol.length === 0) {
      await db.insert(schema.enrollments).values({
        tenantId: tenant.id,
        studentId: aarav.id,
        courseId: allCourses[0].id,
        amountInr: 2499,
        paymentProvider: "razorpay_demo",
        razorpayOrderId: "order_demo_100041",
        razorpayPaymentId: "pay_demo_100041",
        paymentMethod: "UPI (Razorpay Test)",
      });
    }
  }

  console.info("NEON ENROLLMENTS MIGRATION & DEMO COURSES READY.");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
