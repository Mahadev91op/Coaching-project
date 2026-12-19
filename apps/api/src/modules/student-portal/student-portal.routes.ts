import { Hono } from "hono";
import { z } from "zod";
import { and, asc, desc, eq } from "drizzle-orm";
import { createDbClient, schema, type DatabaseClient } from "@devsamp/database";

/**
 * Student Portal API module (demo multi-tenant foundation backed by live Neon PostgreSQL).
 * Every query is strictly scoped by `tenantId` resolved server-side.
 */

let cachedDb: DatabaseClient | null = null;

function getDb(): DatabaseClient {
  if (!cachedDb) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL is not configured on the API server.");
    }
    cachedDb = createDbClient(databaseUrl);
  }
  return cachedDb;
}

async function resolveDemoActor(db: DatabaseClient, joinCodeHeader?: string | null) {
  const joinCode = (joinCodeHeader ?? "NORTH1").trim().toUpperCase();
  const [tenant] = await db
    .select()
    .from(schema.tenants)
    .where(eq(schema.tenants.joinCode, joinCode))
    .limit(1);

  const fallbackTenant =
    tenant ?? (await db.select().from(schema.tenants).limit(1))[0];

  if (!fallbackTenant) {
    throw new Error("No tenant found in database. Run the seed script first.");
  }

  const [student] = await db
    .select()
    .from(schema.users)
    .where(
      and(
        eq(schema.users.tenantId, fallbackTenant.id),
        eq(schema.users.role, "student"),
      ),
    )
    .limit(1);

  if (!student) {
    throw new Error("No student record found for tenant. Run the seed script first.");
  }

  return { tenant: fallbackTenant, student };
}

export function createStudentPortalRoutes(): Hono {
  const router = new Hono();

  // Join institute by code (verified against DB)
  router.post("/auth/join-institute", async (c) => {
    const parsed = z
      .object({ code: z.string().trim().min(3).max(20) })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Enter a valid institute code." },
        },
        400,
      );
    }

    const db = getDb();
    const [tenant] = await db
      .select({
        id: schema.tenants.id,
        name: schema.tenants.name,
        slug: schema.tenants.slug,
        joinCode: schema.tenants.joinCode,
        tagline: schema.tenants.tagline,
        primaryColor: schema.tenants.primaryColor,
      })
      .from(schema.tenants)
      .where(eq(schema.tenants.joinCode, parsed.data.code.toUpperCase()))
      .limit(1);

    if (!tenant) {
      return c.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: "No institute found for this code. Try NORTH1 for the demo workspace.",
          },
        },
        404,
      );
    }

    return c.json({ success: true, data: tenant });
  });

  // Home dashboard aggregate
  router.get("/student/home", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));

    const [courseRows, liveRows, assignmentRows, testRows, notifRows, scheduleRows] =
      await Promise.all([
        db.select().from(schema.courses).where(eq(schema.courses.tenantId, tenant.id)),
        db.select().from(schema.liveClasses).where(eq(schema.liveClasses.tenantId, tenant.id)),
        db.select().from(schema.assignments).where(eq(schema.assignments.tenantId, tenant.id)),
        db.select().from(schema.tests).where(eq(schema.tests.tenantId, tenant.id)),
        db
          .select()
          .from(schema.notifications)
          .where(eq(schema.notifications.tenantId, tenant.id))
          .orderBy(desc(schema.notifications.createdAt)),
        db
          .select()
          .from(schema.timetableSlots)
          .where(
            and(
              eq(schema.timetableSlots.tenantId, tenant.id),
              eq(schema.timetableSlots.dayOfWeek, "Mon"),
            ),
          )
          .orderBy(asc(schema.timetableSlots.sortOrder)),
      ]);

    const avgProgress =
      courseRows.length > 0
        ? Math.round(
            courseRows.reduce((sum, item) => sum + item.progressPercent, 0) / courseRows.length,
          )
        : 0;

    return c.json({
      success: true,
      data: {
        tenant: {
          id: tenant.id,
          name: tenant.name,
          joinCode: tenant.joinCode,
          tagline: tenant.tagline,
          primaryColor: tenant.primaryColor,
        },
        student: {
          id: student.id,
          fullName: student.fullName,
          email: student.email,
          rollNumber: student.rollNumber,
          batchName: student.batchName,
        },
        metrics: {
          progressPercent: avgProgress,
          pendingTasks: assignmentRows.filter((a) => a.status === "pending").length,
          dueTests: testRows.filter((t) => t.status !== "completed").length,
          unreadNotifications: notifRows.filter((n) => !n.isRead).length,
        },
        featuredLiveClass: liveRows.find((l) => l.status === "live") ?? liveRows[0] ?? null,
        continueCourses: courseRows,
        todaySchedule: scheduleRows,
        pendingAssignments: assignmentRows.filter((a) => a.status === "pending"),
        upcomingTests: testRows.filter((t) => t.status !== "completed"),
        announcements: notifRows.slice(0, 3),
      },
    });
  });

  // Courses & lessons
  router.get("/student/courses", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.courses)
      .where(eq(schema.courses.tenantId, tenant.id))
      .orderBy(asc(schema.courses.title));
    return c.json({ success: true, data: rows });
  });

  router.get("/student/courses/:courseId", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const courseId = c.req.param("courseId");

    const [course] = await db
      .select()
      .from(schema.courses)
      .where(and(eq(schema.courses.id, courseId), eq(schema.courses.tenantId, tenant.id)))
      .limit(1);

    if (!course) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Course not found." } },
        404,
      );
    }

    const lessonRows = await db
      .select()
      .from(schema.lessons)
      .where(and(eq(schema.lessons.courseId, courseId), eq(schema.lessons.tenantId, tenant.id)))
      .orderBy(asc(schema.lessons.sortOrder));

    return c.json({ success: true, data: { course, lessons: lessonRows } });
  });

  router.get("/student/lessons/:lessonId", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const lessonId = c.req.param("lessonId");

    const [lesson] = await db
      .select()
      .from(schema.lessons)
      .where(and(eq(schema.lessons.id, lessonId), eq(schema.lessons.tenantId, tenant.id)))
      .limit(1);

    if (!lesson) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Lesson not found." } },
        404,
      );
    }

    const materials = await db
      .select()
      .from(schema.studyMaterials)
      .where(
        and(
          eq(schema.studyMaterials.courseId, lesson.courseId),
          eq(schema.studyMaterials.tenantId, tenant.id),
        ),
      );

    return c.json({ success: true, data: { lesson, materials } });
  });

  router.post("/student/lessons/:lessonId/complete", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const lessonId = c.req.param("lessonId");

    const [updated] = await db
      .update(schema.lessons)
      .set({ isCompleted: true })
      .where(and(eq(schema.lessons.id, lessonId), eq(schema.lessons.tenantId, tenant.id)))
      .returning();

    if (!updated) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Lesson not found." } },
        404,
      );
    }

    const allLessons = await db
      .select()
      .from(schema.lessons)
      .where(
        and(eq(schema.lessons.courseId, updated.courseId), eq(schema.lessons.tenantId, tenant.id)),
      );
    const completedCount = allLessons.filter((l) => l.isCompleted).length;
    const progressPercent =
      allLessons.length > 0 ? Math.round((completedCount / allLessons.length) * 100) : 0;

    await db
      .update(schema.courses)
      .set({ completedLessons: completedCount, progressPercent })
      .where(and(eq(schema.courses.id, updated.courseId), eq(schema.courses.tenantId, tenant.id)));

    return c.json({ success: true, data: { lesson: updated, progressPercent } });
  });

  // Live classes
  router.get("/student/live-classes", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.liveClasses)
      .where(eq(schema.liveClasses.tenantId, tenant.id));
    return c.json({ success: true, data: rows });
  });

  // Study materials
  router.get("/student/materials", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.studyMaterials)
      .where(eq(schema.studyMaterials.tenantId, tenant.id));
    return c.json({ success: true, data: rows });
  });

  router.post("/student/materials/:id/favourite", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const id = c.req.param("id");
    const [existing] = await db
      .select()
      .from(schema.studyMaterials)
      .where(and(eq(schema.studyMaterials.id, id), eq(schema.studyMaterials.tenantId, tenant.id)))
      .limit(1);

    if (!existing) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Material not found." } },
        404,
      );
    }

    const [updated] = await db
      .update(schema.studyMaterials)
      .set({ isFavourite: !existing.isFavourite })
      .where(and(eq(schema.studyMaterials.id, id), eq(schema.studyMaterials.tenantId, tenant.id)))
      .returning();

    return c.json({ success: true, data: updated });
  });

  // Assignments
  router.get("/student/assignments", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.assignments)
      .where(eq(schema.assignments.tenantId, tenant.id));
    return c.json({ success: true, data: rows });
  });

  router.post("/student/assignments/:id/submit", async (c) => {
    const parsed = z
      .object({ submissionText: z.string().trim().min(5).max(2000) })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Please write at least 5 characters." },
        },
        400,
      );
    }

    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const id = c.req.param("id");

    const [updated] = await db
      .update(schema.assignments)
      .set({ status: "submitted", submissionText: parsed.data.submissionText })
      .where(and(eq(schema.assignments.id, id), eq(schema.assignments.tenantId, tenant.id)))
      .returning();

    if (!updated) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Assignment not found." } },
        404,
      );
    }

    return c.json({ success: true, data: updated });
  });

  // Doubts
  router.get("/student/doubts", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.doubts)
      .where(and(eq(schema.doubts.tenantId, tenant.id), eq(schema.doubts.studentId, student.id)))
      .orderBy(desc(schema.doubts.createdAt));
    return c.json({ success: true, data: rows });
  });

  router.post("/student/doubts", async (c) => {
    const parsed = z
      .object({
        courseName: z.string().trim().min(2),
        chapterName: z.string().trim().min(2),
        question: z.string().trim().min(5).max(1000),
      })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Please fill all doubt fields." },
        },
        400,
      );
    }

    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const [created] = await db
      .insert(schema.doubts)
      .values({
        tenantId: tenant.id,
        studentId: student.id,
        ...parsed.data,
      })
      .returning();

    return c.json({ success: true, data: created }, 201);
  });

  // Tests
  router.get("/student/tests", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db.select().from(schema.tests).where(eq(schema.tests.tenantId, tenant.id));
    return c.json({ success: true, data: rows });
  });

  router.get("/student/tests/:id", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const id = c.req.param("id");
    const [test] = await db
      .select()
      .from(schema.tests)
      .where(and(eq(schema.tests.id, id), eq(schema.tests.tenantId, tenant.id)))
      .limit(1);

    if (!test) {
      return c.json({ success: false, error: { code: "NOT_FOUND", message: "Test not found." } }, 404);
    }

    const questions = await db
      .select()
      .from(schema.testQuestions)
      .where(and(eq(schema.testQuestions.testId, id), eq(schema.testQuestions.tenantId, tenant.id)))
      .orderBy(asc(schema.testQuestions.sortOrder));

    return c.json({ success: true, data: { test, questions } });
  });

  router.post("/student/tests/:id/submit", async (c) => {
    const parsed = z
      .object({ answers: z.record(z.string(), z.enum(["A", "B", "C", "D"])) })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid answers payload." } },
        400,
      );
    }

    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const id = c.req.param("id");

    const questions = await db
      .select()
      .from(schema.testQuestions)
      .where(and(eq(schema.testQuestions.testId, id), eq(schema.testQuestions.tenantId, tenant.id)))
      .orderBy(asc(schema.testQuestions.sortOrder));

    if (questions.length === 0) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "No questions found for test." } },
        404,
      );
    }

    const marksPerQuestion = 5;
    let correctCount = 0;
    const review = questions.map((q) => {
      const selected = parsed.data.answers[q.id] ?? null;
      const isCorrect = selected === q.correctOption;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        questionText: q.questionText,
        selectedOption: selected,
        correctOption: q.correctOption,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const score = correctCount * marksPerQuestion;
    const accuracyPercent = Math.round((correctCount / questions.length) * 100);

    await db
      .update(schema.tests)
      .set({ status: "completed", bestScore: score, accuracyPercent })
      .where(and(eq(schema.tests.id, id), eq(schema.tests.tenantId, tenant.id)));

    return c.json({
      success: true,
      data: {
        score,
        totalMarks: questions.length * marksPerQuestion,
        correctCount,
        totalQuestions: questions.length,
        accuracyPercent,
        review,
      },
    });
  });

  // Attendance & Timetable
  router.get("/student/attendance", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.attendanceRecords)
      .where(
        and(
          eq(schema.attendanceRecords.tenantId, tenant.id),
          eq(schema.attendanceRecords.studentId, student.id),
        ),
      );
    const presentCount = rows.filter((r) => r.status === "present").length;
    const lateCount = rows.filter((r) => r.status === "late").length;
    const percent =
      rows.length > 0 ? Math.round(((presentCount + lateCount * 0.5) / rows.length) * 100) : 100;
    return c.json({
      success: true,
      data: {
        summary: {
          percent,
          total: rows.length,
          present: presentCount,
          late: lateCount,
          absent: rows.filter((r) => r.status === "absent").length,
        },
        records: rows,
      },
    });
  });

  router.get("/student/timetable", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.timetableSlots)
      .where(eq(schema.timetableSlots.tenantId, tenant.id))
      .orderBy(asc(schema.timetableSlots.sortOrder));
    return c.json({ success: true, data: rows });
  });

  // Fees & Demo Checkout
  router.get("/student/fees", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.feeInvoices)
      .where(
        and(eq(schema.feeInvoices.tenantId, tenant.id), eq(schema.feeInvoices.studentId, student.id)),
      );
    const pendingAmount = rows
      .filter((r) => r.status === "pending")
      .reduce((sum, r) => sum + r.amountInr, 0);
    const paidAmount = rows
      .filter((r) => r.status === "paid")
      .reduce((sum, r) => sum + r.amountInr, 0);
    return c.json({ success: true, data: { summary: { pendingAmount, paidAmount }, invoices: rows } });
  });

  router.post("/student/fees/:id/pay", async (c) => {
    const parsed = z
      .object({ paymentMethod: z.string().trim().min(2).default("UPI (Demo)") })
      .safeParse(await c.req.json().catch(() => ({})));
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const id = c.req.param("id");
    const receiptNumber = `NB-RCP-${Date.now().toString().slice(-6)}`;

    const [updated] = await db
      .update(schema.feeInvoices)
      .set({
        status: "paid",
        receiptNumber,
        paymentMethod: parsed.success ? parsed.data.paymentMethod : "UPI (Demo)",
        paidAtLabel: "Just now · Demo Checkout",
      })
      .where(
        and(
          eq(schema.feeInvoices.id, id),
          eq(schema.feeInvoices.tenantId, tenant.id),
          eq(schema.feeInvoices.studentId, student.id),
        ),
      )
      .returning();

    if (!updated) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Invoice not found." } },
        404,
      );
    }

    return c.json({ success: true, data: updated });
  });

  // Academic Performance & Certificates
  router.get("/student/performance", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const [courseRows, testRows, certRows] = await Promise.all([
      db.select().from(schema.courses).where(eq(schema.courses.tenantId, tenant.id)),
      db.select().from(schema.tests).where(eq(schema.tests.tenantId, tenant.id)),
      db
        .select()
        .from(schema.certificates)
        .where(
          and(
            eq(schema.certificates.tenantId, tenant.id),
            eq(schema.certificates.studentId, student.id),
          ),
        ),
    ]);
    const completedTests = testRows.filter((t) => t.status === "completed");
    const avgAccuracy =
      completedTests.length > 0
        ? Math.round(
            completedTests.reduce((sum, t) => sum + (t.accuracyPercent ?? 0), 0) /
              completedTests.length,
          )
        : 0;
    return c.json({
      success: true,
      data: {
        avgAccuracy,
        completedTestsCount: completedTests.length,
        subjects: courseRows.map((cRow) => ({
          id: cRow.id,
          name: cRow.title,
          progressPercent: cRow.progressPercent,
          accentColor: cRow.accentColor,
        })),
        tests: completedTests,
        certificates: certRows,
      },
    });
  });

  // Notifications
  router.get("/student/notifications", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.notifications)
      .where(eq(schema.notifications.tenantId, tenant.id))
      .orderBy(desc(schema.notifications.createdAt));
    return c.json({ success: true, data: rows });
  });

  router.post("/student/notifications/:id/read", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const id = c.req.param("id");
    const [updated] = await db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(and(eq(schema.notifications.id, id), eq(schema.notifications.tenantId, tenant.id)))
      .returning();
    return c.json({ success: true, data: updated ?? null });
  });

  // Profile
  router.get("/student/profile", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    return c.json({ success: true, data: { tenant, student } });
  });

  router.patch("/student/profile", async (c) => {
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120).optional(),
        phone: z.string().trim().min(5).max(30).optional(),
        language: z.string().trim().min(2).max(30).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid profile update." } },
        400,
      );
    }

    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const [updated] = await db
      .update(schema.users)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(schema.users.id, student.id), eq(schema.users.tenantId, tenant.id)))
      .returning();
    return c.json({ success: true, data: updated });
  });

  // Support tickets
  router.get("/student/support", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const rows = await db
      .select()
      .from(schema.supportTickets)
      .where(
        and(
          eq(schema.supportTickets.tenantId, tenant.id),
          eq(schema.supportTickets.studentId, student.id),
        ),
      )
      .orderBy(desc(schema.supportTickets.createdAt));
    return c.json({ success: true, data: rows });
  });

  router.post("/student/support", async (c) => {
    const parsed = z
      .object({
        subject: z.string().trim().min(3).max(140),
        message: z.string().trim().min(5).max(1500),
      })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Fill subject and message." } },
        400,
      );
    }

    const db = getDb();
    const { tenant, student } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const [created] = await db
      .insert(schema.supportTickets)
      .values({
        tenantId: tenant.id,
        studentId: student.id,
        ...parsed.data,
      })
      .returning();
    return c.json({ success: true, data: created }, 201);
  });

  return router;
}
