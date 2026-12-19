import crypto from "node:crypto";
import { Hono } from "hono";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { createDbClient, schema } from "@devsamp/database";

function hashAdminSetPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

/**
 * Complete Admin Control API — strictly tenant-scoped CRUD against Neon PostgreSQL.
 * Covers Students, Direct Password Reset (no OTP), Login Logs, Courses, Lessons,
 * Fee Payments, Live Classes, Materials, Assignments, Tests, Doubts, Support & Announcements.
 */
export function createAdminErpRoutes(): Hono {
  const router = new Hono();
  const overviewCache = new Map<string, { expiresAt: number; payload: unknown }>();
  const invalidateOverviewCache = () => overviewCache.clear();

  // Invalidate server cache automatically after any successful Admin mutation
  router.use("*", async (c, next) => {
    await next();
    if (c.req.method !== "GET" && c.res.status < 400) {
      invalidateOverviewCache();
    }
  });

  const resolveTenant = async (tenantCodeHeader?: string) => {
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
      throw new Error("DATABASE_URL is not configured.");
    }
    const db = createDbClient(dbUrl);
    const joinCode = (tenantCodeHeader?.trim() || "NORTH1").toUpperCase();
    const [byCode] = await db
      .select()
      .from(schema.tenants)
      .where(eq(schema.tenants.joinCode, joinCode))
      .limit(1);

    if (byCode) return { db, tenant: byCode };

    const [fallback] = await db.select().from(schema.tenants).limit(1);
    if (!fallback) {
      throw new Error("No tenant found in Neon PostgreSQL.");
    }
    return { db, tenant: fallback };
  };

  router.get("/overview", async (c) => {
    const tenantHeader = (c.req.header("x-tenant-code")?.trim() || "NORTH1").toUpperCase();
    const cached = overviewCache.get(tenantHeader);
    if (cached && cached.expiresAt > Date.now()) {
      c.header("Cache-Control", "private, max-age=10");
      return c.json(cached.payload as Record<string, unknown>);
    }

    const { db, tenant } = await resolveTenant(tenantHeader);

    const [
      rawStudents,
      loginLogs,
      courses,
      lessons,
      enrollments,
      feeInvoices,
      tests,
      attendance,
      liveClasses,
      materials,
      assignments,
      doubts,
      certificates,
      notifications,
      supportTickets,
      reviews,
    ] = await Promise.all([
      db
        .select()
        .from(schema.users)
        .where(eq(schema.users.tenantId, tenant.id))
        .orderBy(desc(schema.users.createdAt)),
      db
        .select()
        .from(schema.loginLogs)
        .where(eq(schema.loginLogs.tenantId, tenant.id))
        .orderBy(desc(schema.loginLogs.loggedInAt))
        .limit(50),
      db.select().from(schema.courses).where(eq(schema.courses.tenantId, tenant.id)),
      db.select().from(schema.lessons).where(eq(schema.lessons.tenantId, tenant.id)),
      db.select().from(schema.enrollments).where(eq(schema.enrollments.tenantId, tenant.id)),
      db
        .select()
        .from(schema.feeInvoices)
        .where(eq(schema.feeInvoices.tenantId, tenant.id))
        .orderBy(desc(schema.feeInvoices.id)),
      db.select().from(schema.tests).where(eq(schema.tests.tenantId, tenant.id)),
      db
        .select()
        .from(schema.attendanceRecords)
        .where(eq(schema.attendanceRecords.tenantId, tenant.id)),
      db.select().from(schema.liveClasses).where(eq(schema.liveClasses.tenantId, tenant.id)),
      db.select().from(schema.studyMaterials).where(eq(schema.studyMaterials.tenantId, tenant.id)),
      db.select().from(schema.assignments).where(eq(schema.assignments.tenantId, tenant.id)),
      db
        .select()
        .from(schema.doubts)
        .where(eq(schema.doubts.tenantId, tenant.id))
        .orderBy(desc(schema.doubts.createdAt)),
      db.select().from(schema.certificates).where(eq(schema.certificates.tenantId, tenant.id)),
      db
        .select()
        .from(schema.notifications)
        .where(eq(schema.notifications.tenantId, tenant.id))
        .orderBy(desc(schema.notifications.createdAt)),
      db
        .select()
        .from(schema.supportTickets)
        .where(eq(schema.supportTickets.tenantId, tenant.id))
        .orderBy(desc(schema.supportTickets.createdAt)),
      db
        .select()
        .from(schema.studentReviews)
        .where(eq(schema.studentReviews.tenantId, tenant.id))
        .orderBy(desc(schema.studentReviews.createdAt)),
    ]);

    const students = rawStudents.map(({ passwordHash, ...rest }) => ({
      ...rest,
      hasPassword: Boolean(passwordHash),
    }));

    const totalRevenueInr = feeInvoices
      .filter((f) => f.status === "paid")
      .reduce((sum, f) => sum + f.amountInr, 0);
    const pendingFeesInr = feeInvoices
      .filter((f) => f.status !== "paid")
      .reduce((sum, f) => sum + f.amountInr, 0);

    const responseBody = {
      success: true,
      data: {
        tenant,
        kpis: {
          studentsCount: students.length,
          coursesCount: courses.length,
          enrollmentsCount: enrollments.length,
          totalRevenueInr,
          pendingFeesInr,
          testsCount: tests.length,
          liveClassesCount: liveClasses.length,
          openDoubtsCount: doubts.filter((d) => d.status === "open").length,
          openTicketsCount: supportTickets.filter((t) => t.status === "open").length,
        },
        students,
        loginLogs,
        courses,
        lessons,
        enrollments,
        feeInvoices,
        tests,
        attendance,
        liveClasses,
        materials,
        assignments,
        doubts,
        certificates,
        notifications,
        supportTickets,
        reviews,
      },
    };
    overviewCache.set(tenantHeader, { expiresAt: Date.now() + 10_000, payload: responseBody });
    c.header("Cache-Control", "private, max-age=10");
    return c.json(responseBody);
  });

  // --- STUDENTS & DIRECT PASSWORD CONTROL (NO OTP) ---
  router.post("/students", async (c) => {
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120),
        email: z.string().trim().toLowerCase().email(),
        phone: z.string().trim().max(25).optional(),
        batchName: z.string().trim().max(120).optional(),
        password: z.string().min(6).max(100).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid student details." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [created] = await db
      .insert(schema.users)
      .values({
        tenantId: tenant.id,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        batchName: parsed.data.batchName ?? "CS Foundation — Batch A",
        rollNumber: `DS-2026-${Math.floor(100 + Math.random() * 899)}`,
        passwordHash: parsed.data.password ? hashAdminSetPassword(parsed.data.password) : null,
        role: "student",
      })
      .returning();

    return c.json({ success: true, data: created }, 201);
  });

  router.patch("/students/:id", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120).optional(),
        email: z.string().trim().toLowerCase().email().optional(),
        phone: z.string().trim().max(30).optional(),
        batchName: z.string().trim().max(120).optional(),
        guardianName: z.string().trim().max(120).optional(),
        guardianPhone: z.string().trim().max(30).optional(),
        status: z.enum(["active", "suspended"]).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid student update." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [updated] = await db
      .update(schema.users)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(schema.users.id, id), eq(schema.users.tenantId, tenant.id)))
      .returning();

    if (!updated) {
      return c.json({ success: false, error: { code: "NOT_FOUND", message: "Student not found." } }, 404);
    }
    return c.json({ success: true, data: updated });
  });

  // Admin power: Set or change student password directly WITHOUT OTP
  router.post("/students/:id/password", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        newPassword: z.string().min(6).max(100),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Password must be at least 6 characters." },
        },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [updated] = await db
      .update(schema.users)
      .set({
        passwordHash: hashAdminSetPassword(parsed.data.newPassword),
        updatedAt: new Date(),
      })
      .where(and(eq(schema.users.id, id), eq(schema.users.tenantId, tenant.id)))
      .returning({ id: schema.users.id, fullName: schema.users.fullName });

    if (!updated) {
      return c.json({ success: false, error: { code: "NOT_FOUND", message: "Student not found." } }, 404);
    }
    return c.json({ success: true, data: { updated: true, student: updated } });
  });

  router.post("/enrollments", async (c) => {
    const parsed = z
      .object({
        studentId: z.string().uuid(),
        courseId: z.string().uuid(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Select student and course." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [existing] = await db
      .select()
      .from(schema.enrollments)
      .where(
        and(
          eq(schema.enrollments.tenantId, tenant.id),
          eq(schema.enrollments.studentId, parsed.data.studentId),
          eq(schema.enrollments.courseId, parsed.data.courseId),
        ),
      )
      .limit(1);

    if (existing) {
      return c.json({ success: true, data: existing });
    }

    const [created] = await db
      .insert(schema.enrollments)
      .values({
        tenantId: tenant.id,
        studentId: parsed.data.studentId,
        courseId: parsed.data.courseId,
        amountInr: 0,
        paymentProvider: "admin_manual",
        razorpayOrderId: `ADM-ORD-${Date.now()}`,
        razorpayPaymentId: `ADM-PAY-${Date.now()}`,
        paymentMethod: "Admin Grant",
      })
      .returning();

    return c.json({ success: true, data: created }, 201);
  });

  // --- COURSES & LESSONS ---
  router.post("/courses", async (c) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160),
        instructorName: z.string().trim().min(2).max(120),
        category: z.string().trim().min(2).max(60),
        priceInr: z.number().int().min(0),
        thumbnailUrl: z.string().trim().url().optional(),
        description: z.string().trim().min(5).max(800).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid course details." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [created] = await db
      .insert(schema.courses)
      .values({
        tenantId: tenant.id,
        title: parsed.data.title,
        instructorName: parsed.data.instructorName,
        category: parsed.data.category,
        priceInr: parsed.data.priceInr,
        originalPriceInr: Math.round(parsed.data.priceInr * 1.4),
        thumbnailUrl: parsed.data.thumbnailUrl ?? null,
        description:
          parsed.data.description ?? "Structured live & recorded coaching program with weekly tests.",
      })
      .returning();

    return c.json({ success: true, data: created }, 201);
  });

  router.delete("/courses/:id", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    await db
      .delete(schema.courses)
      .where(and(eq(schema.courses.id, id), eq(schema.courses.tenantId, tenant.id)));
    return c.json({ success: true, data: { deleted: true } });
  });

  router.post("/lessons", async (c) => {
    const parsed = z
      .object({
        courseId: z.string().uuid(),
        title: z.string().trim().min(2).max(160),
        chapterTitle: z.string().trim().min(2).max(120),
        durationMinutes: z.number().int().min(1).max(300).optional(),
        videoUrl: z.string().trim().url().optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid lesson fields." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [created] = await db
      .insert(schema.lessons)
      .values({
        tenantId: tenant.id,
        courseId: parsed.data.courseId,
        subjectName: "Core Curriculum",
        title: parsed.data.title,
        chapterTitle: parsed.data.chapterTitle,
        durationMinutes: parsed.data.durationMinutes ?? 30,
        videoUrl: parsed.data.videoUrl ?? "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      })
      .returning();
    return c.json({ success: true, data: created }, 201);
  });

  router.delete("/lessons/:id", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    await db
      .delete(schema.lessons)
      .where(and(eq(schema.lessons.id, id), eq(schema.lessons.tenantId, tenant.id)));
    return c.json({ success: true, data: { deleted: true } });
  });

  // --- PAYMENTS & FEE INVOICES ---
  router.post("/payments", async (c) => {
    const parsed = z
      .object({
        studentId: z.string().uuid(),
        title: z.string().trim().min(3).max(160),
        amountInr: z.number().int().min(1),
        dueDateLabel: z.string().trim().min(2).max(40),
        status: z.enum(["paid", "pending"]).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid invoice details." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const isPaid = parsed.data.status === "paid";
    const [created] = await db
      .insert(schema.feeInvoices)
      .values({
        tenantId: tenant.id,
        studentId: parsed.data.studentId,
        title: parsed.data.title,
        amountInr: parsed.data.amountInr,
        dueDateLabel: parsed.data.dueDateLabel,
        status: isPaid ? "paid" : "pending",
        paidAtLabel: isPaid ? new Date().toLocaleDateString("en-IN") : null,
        receiptNumber: isPaid ? `RCP-${Date.now().toString().slice(-6)}` : null,
      })
      .returning();

    return c.json({ success: true, data: created }, 201);
  });

  router.patch("/payments/:id", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        status: z.enum(["paid", "pending", "refunded"]),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid payment status." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const isPaid = parsed.data.status === "paid";
    const [updated] = await db
      .update(schema.feeInvoices)
      .set({
        status: parsed.data.status,
        paidAtLabel: isPaid ? new Date().toLocaleDateString("en-IN") : null,
        receiptNumber: isPaid ? `RCP-${Date.now().toString().slice(-6)}` : null,
      })
      .where(and(eq(schema.feeInvoices.id, id), eq(schema.feeInvoices.tenantId, tenant.id)))
      .returning();

    return c.json({ success: true, data: updated });
  });

  // --- LIVE CLASSES ---
  router.post("/live-classes", async (c) => {
    const parsed = z
      .object({
        courseId: z.string().uuid().optional(),
        title: z.string().trim().min(3).max(160),
        topic: z.string().trim().min(2).max(120),
        instructorName: z.string().trim().min(2).max(100),
        scheduledLabel: z.string().trim().min(2).max(80),
        streamUrl: z.string().trim().url().optional(),
        status: z.enum(["live", "upcoming", "recorded"]).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid live class details." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    let courseId = parsed.data.courseId;
    if (!courseId) {
      const [firstCourse] = await db
        .select({ id: schema.courses.id })
        .from(schema.courses)
        .where(eq(schema.courses.tenantId, tenant.id))
        .limit(1);
      courseId = firstCourse?.id;
    }
    if (!courseId) {
      return c.json(
        { success: false, error: { code: "BAD_REQUEST", message: "Create a course first." } },
        400,
      );
    }

    const [created] = await db
      .insert(schema.liveClasses)
      .values({
        tenantId: tenant.id,
        courseId,
        title: parsed.data.title,
        topic: parsed.data.topic,
        instructorName: parsed.data.instructorName,
        scheduledLabel: parsed.data.scheduledLabel,
        startsInLabel: parsed.data.status === "live" ? "Live Now" : "Scheduled",
        streamUrl: parsed.data.streamUrl ?? "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        status: parsed.data.status ?? "upcoming",
      })
      .returning();
    return c.json({ success: true, data: created }, 201);
  });

  router.patch("/live-classes/:id", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({ status: z.enum(["live", "upcoming", "recorded"]) })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid status." } }, 400);
    }
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [updated] = await db
      .update(schema.liveClasses)
      .set({ status: parsed.data.status })
      .where(and(eq(schema.liveClasses.id, id), eq(schema.liveClasses.tenantId, tenant.id)))
      .returning();
    return c.json({ success: true, data: updated });
  });

  router.delete("/live-classes/:id", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    await db
      .delete(schema.liveClasses)
      .where(and(eq(schema.liveClasses.id, id), eq(schema.liveClasses.tenantId, tenant.id)));
    return c.json({ success: true, data: { deleted: true } });
  });

  // --- MATERIALS, ASSIGNMENTS & TESTS ---
  router.post("/materials", async (c) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160),
        subjectName: z.string().trim().min(2).max(80),
        externalUrl: z.string().trim().url().optional(),
        fileSizeLabel: z.string().trim().max(30).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid material." } }, 400);
    }
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [created] = await db
      .insert(schema.studyMaterials)
      .values({
        tenantId: tenant.id,
        title: parsed.data.title,
        subjectName: parsed.data.subjectName,
        externalUrl: parsed.data.externalUrl ?? "https://drive.google.com/",
        fileSizeLabel: parsed.data.fileSizeLabel ?? "2.4 MB PDF",
      })
      .returning();
    return c.json({ success: true, data: created }, 201);
  });

  router.delete("/materials/:id", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    await db
      .delete(schema.studyMaterials)
      .where(and(eq(schema.studyMaterials.id, id), eq(schema.studyMaterials.tenantId, tenant.id)));
    return c.json({ success: true, data: { deleted: true } });
  });

  router.post("/assignments", async (c) => {
    const parsed = z
      .object({
        courseId: z.string().uuid().optional(),
        title: z.string().trim().min(3).max(160),
        subjectName: z.string().trim().min(2).max(80),
        dueDateLabel: z.string().trim().min(2).max(40),
        instructions: z.string().trim().min(3).max(600),
      })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid assignment." } }, 400);
    }
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    let courseId = parsed.data.courseId;
    if (!courseId) {
      const [firstCourse] = await db
        .select({ id: schema.courses.id })
        .from(schema.courses)
        .where(eq(schema.courses.tenantId, tenant.id))
        .limit(1);
      courseId = firstCourse?.id;
    }
    if (!courseId) {
      return c.json(
        { success: false, error: { code: "BAD_REQUEST", message: "Create a course first." } },
        400,
      );
    }
    const [created] = await db
      .insert(schema.assignments)
      .values({
        tenantId: tenant.id,
        courseId,
        title: parsed.data.title,
        subjectName: parsed.data.subjectName,
        dueDateLabel: parsed.data.dueDateLabel,
        instructions: parsed.data.instructions,
      })
      .returning();
    return c.json({ success: true, data: created }, 201);
  });

  router.delete("/assignments/:id", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    await db
      .delete(schema.assignments)
      .where(and(eq(schema.assignments.id, id), eq(schema.assignments.tenantId, tenant.id)));
    return c.json({ success: true, data: { deleted: true } });
  });

  router.post("/tests", async (c) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160),
        subjectName: z.string().trim().min(2).max(80),
        durationMinutes: z.number().int().min(5).max(300),
        totalMarks: z.number().int().min(5).max(1000),
        scheduledLabel: z.string().trim().min(2).max(60).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid test." } }, 400);
    }
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [created] = await db
      .insert(schema.tests)
      .values({
        tenantId: tenant.id,
        title: parsed.data.title,
        subjectName: parsed.data.subjectName,
        durationMinutes: parsed.data.durationMinutes,
        totalMarks: parsed.data.totalMarks,
        scheduledLabel: parsed.data.scheduledLabel ?? "Scheduled",
      })
      .returning();
    return c.json({ success: true, data: created }, 201);
  });

  router.delete("/tests/:id", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    await db
      .delete(schema.tests)
      .where(and(eq(schema.tests.id, id), eq(schema.tests.tenantId, tenant.id)));
    return c.json({ success: true, data: { deleted: true } });
  });

  // --- DOUBTS & SUPPORT TICKETS ---
  router.patch("/doubts/:id", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({ teacherReply: z.string().trim().min(2).max(1000) })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Enter an answer." } }, 400);
    }
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [updated] = await db
      .update(schema.doubts)
      .set({ teacherReply: parsed.data.teacherReply, status: "answered" })
      .where(and(eq(schema.doubts.id, id), eq(schema.doubts.tenantId, tenant.id)))
      .returning();
    return c.json({ success: true, data: updated });
  });

  router.patch("/support/:id", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({ reply: z.string().trim().min(2).max(1000) })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Enter a reply." } }, 400);
    }
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [updated] = await db
      .update(schema.supportTickets)
      .set({ reply: parsed.data.reply, status: "resolved" })
      .where(and(eq(schema.supportTickets.id, id), eq(schema.supportTickets.tenantId, tenant.id)))
      .returning();
    return c.json({ success: true, data: updated });
  });

  // --- NOTIFICATIONS & REVIEWS ---
  router.post("/notifications", async (c) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(140),
        body: z.string().trim().min(5).max(600),
        category: z.enum(["announcement", "live", "assignment", "test", "fee"]).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Fill title and message." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [created] = await db
      .insert(schema.notifications)
      .values({
        tenantId: tenant.id,
        title: parsed.data.title,
        body: parsed.data.body,
        category: parsed.data.category ?? "announcement",
        timeLabel: "Just now",
      })
      .returning();

    return c.json({ success: true, data: created }, 201);
  });

  router.delete("/notifications/:id", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    await db
      .delete(schema.notifications)
      .where(and(eq(schema.notifications.id, id), eq(schema.notifications.tenantId, tenant.id)));
    return c.json({ success: true, data: { deleted: true } });
  });

  router.delete("/reviews/:id", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    await db
      .delete(schema.studentReviews)
      .where(and(eq(schema.studentReviews.id, id), eq(schema.studentReviews.tenantId, tenant.id)));
    return c.json({ success: true, data: { deleted: true } });
  });

  return router;
}
