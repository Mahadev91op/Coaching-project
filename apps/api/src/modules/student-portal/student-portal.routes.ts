import crypto from "node:crypto";
import { Hono } from "hono";
import { z } from "zod";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { createDbClient, schema, type DatabaseClient } from "@devsamp/database";
import { sendEmailOtpMail } from "./email-otp.service.js";
import { verifyMagicLoginToken } from "./magic-link.service.js";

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

async function resolveDemoActor(
  db: DatabaseClient,
  joinCodeHeader?: string | null,
  userIdHeader?: string | null,
) {
  const joinCode = (joinCodeHeader ?? "NORTH1").trim().toUpperCase();
  const [tenant] = await db
    .select()
    .from(schema.tenants)
    .where(eq(schema.tenants.joinCode, joinCode))
    .limit(1);

  const fallbackTenant = tenant ?? (await db.select().from(schema.tenants).limit(1))[0];

  if (!fallbackTenant) {
    throw new Error("No tenant found in database. Run the seed script first.");
  }

  // If the client provides an active userId, load that exact user within this tenant.
  const requestedUserId = userIdHeader?.trim();
  if (requestedUserId && /^[0-9a-f-]{36}$/i.test(requestedUserId)) {
    const [matched] = await db
      .select()
      .from(schema.users)
      .where(
        and(eq(schema.users.id, requestedUserId), eq(schema.users.tenantId, fallbackTenant.id)),
      )
      .limit(1);
    if (matched) {
      return { tenant: fallbackTenant, student: matched };
    }
  }

  const [student] = await db
    .select()
    .from(schema.users)
    .where(and(eq(schema.users.tenantId, fallbackTenant.id), eq(schema.users.role, "student")))
    .limit(1);

  if (!student) {
    throw new Error("No student record found for tenant. Run the seed script first.");
  }

  return { tenant: fallbackTenant, student };
}

export function createStudentPortalRoutes(): Hono {
  const router = new Hono();

  // Public Explore Courses Marketplace (no login required)
  router.get("/explore/courses", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const requestedUserId = c.req.header("x-user-id")?.trim();

    const courseRows = await db
      .select()
      .from(schema.courses)
      .where(eq(schema.courses.tenantId, tenant.id))
      .orderBy(asc(schema.courses.title));

    let enrolledCourseIds = new Set<string>();
    if (requestedUserId && /^[0-9a-f-]{36}$/i.test(requestedUserId)) {
      const userEnrollments = await db
        .select({ courseId: schema.enrollments.courseId })
        .from(schema.enrollments)
        .where(
          and(
            eq(schema.enrollments.tenantId, tenant.id),
            eq(schema.enrollments.studentId, requestedUserId),
          ),
        );
      enrolledCourseIds = new Set(userEnrollments.map((e) => e.courseId));
    }

    return c.json({
      success: true,
      data: courseRows.map((row) => ({
        ...row,
        isEnrolled: enrolledCourseIds.has(row.id),
      })),
    });
  });

  // Public Course Detail + Syllabus Preview (no login required)
  router.get("/explore/courses/:courseId", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const courseId = c.req.param("courseId");
    const requestedUserId = c.req.header("x-user-id")?.trim();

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

    let enrollmentRecord = null;
    if (requestedUserId && /^[0-9a-f-]{36}$/i.test(requestedUserId)) {
      const [found] = await db
        .select()
        .from(schema.enrollments)
        .where(
          and(
            eq(schema.enrollments.tenantId, tenant.id),
            eq(schema.enrollments.studentId, requestedUserId),
            eq(schema.enrollments.courseId, courseId),
          ),
        )
        .limit(1);
      enrollmentRecord = found ?? null;
    }

    return c.json({
      success: true,
      data: {
        course: { ...course, isEnrolled: Boolean(enrollmentRecord) },
        enrollment: enrollmentRecord,
        lessons: lessonRows,
      },
    });
  });

  // List logged-in student's purchased/enrolled courses with exact purchase dates
  router.get("/student/enrollments", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(
      db,
      c.req.header("x-tenant-code"),
      c.req.header("x-user-id"),
    );

    const enrollmentRows = await db
      .select()
      .from(schema.enrollments)
      .where(
        and(
          eq(schema.enrollments.tenantId, tenant.id),
          eq(schema.enrollments.studentId, student.id),
        ),
      )
      .orderBy(desc(schema.enrollments.enrolledAt));

    const courseRows = await db
      .select()
      .from(schema.courses)
      .where(eq(schema.courses.tenantId, tenant.id));

    const courseMap = new Map(courseRows.map((row) => [row.id, row]));

    const items = enrollmentRows
      .map((e) => {
        const course = courseMap.get(e.courseId);
        if (!course) return null;
        return {
          enrollmentId: e.id,
          courseId: course.id,
          title: course.title,
          instructorName: course.instructorName,
          category: course.category,
          thumbnailUrl: course.thumbnailUrl,
          accentColor: course.accentColor,
          progressPercent: course.progressPercent,
          totalLessons: course.totalLessons,
          completedLessons: course.completedLessons,
          amountInr: e.amountInr,
          razorpayOrderId: e.razorpayOrderId,
          razorpayPaymentId: e.razorpayPaymentId,
          paymentMethod: e.paymentMethod,
          enrolledAt: e.enrolledAt,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return c.json({ success: true, data: items });
  });

  // Demo Razorpay Checkout & Enrollment Creation (records real row in Neon DB)
  router.post("/enrollments/purchase", async (c) => {
    const parsed = z
      .object({
        courseId: z.string().uuid(),
        paymentMethod: z.string().trim().min(2).default("UPI (Razorpay Test)"),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid purchase request." },
        },
        400,
      );
    }

    const db = getDb();
    const { tenant, student } = await resolveDemoActor(
      db,
      c.req.header("x-tenant-code"),
      c.req.header("x-user-id"),
    );

    const [course] = await db
      .select()
      .from(schema.courses)
      .where(
        and(eq(schema.courses.id, parsed.data.courseId), eq(schema.courses.tenantId, tenant.id)),
      )
      .limit(1);

    if (!course) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Course not found." } },
        404,
      );
    }

    const [existing] = await db
      .select()
      .from(schema.enrollments)
      .where(
        and(
          eq(schema.enrollments.tenantId, tenant.id),
          eq(schema.enrollments.studentId, student.id),
          eq(schema.enrollments.courseId, course.id),
        ),
      )
      .limit(1);

    if (existing) {
      return c.json({ success: true, data: { enrollment: existing, alreadyEnrolled: true } });
    }

    const suffix = Date.now().toString().slice(-8);
    const razorpayOrderId = `order_demo_${suffix}`;
    const razorpayPaymentId = `pay_demo_${suffix}`;

    const [created] = await db
      .insert(schema.enrollments)
      .values({
        tenantId: tenant.id,
        studentId: student.id,
        courseId: course.id,
        amountInr: course.priceInr,
        paymentProvider: "razorpay_demo",
        razorpayOrderId,
        razorpayPaymentId,
        paymentMethod: parsed.data.paymentMethod,
        status: "active",
      })
      .returning();

    return c.json({ success: true, data: { enrollment: created, alreadyEnrolled: false } }, 201);
  });

  // Real Email OTP: send & verify via SMTP + Neon DB
  router.post("/auth/send-email-otp", async (c) => {
    const parsed = z
      .object({
        email: z.string().trim().toLowerCase().email(),
        purpose: z.enum(["auth", "verify_email"]).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Enter a valid email address." },
        },
        400,
      );
    }

    const db = getDb();

    // Strict 60-second cooldown per email to prevent spam or duplicate sends
    const [recentOtp] = await db
      .select({ id: schema.emailOtps.id })
      .from(schema.emailOtps)
      .where(
        and(
          eq(schema.emailOtps.email, parsed.data.email),
          sql`${schema.emailOtps.createdAt} > NOW() - interval '60 seconds'`,
        ),
      )
      .limit(1);

    if (recentOtp) {
      return c.json(
        {
          success: false,
          error: {
            code: "OTP_COOLDOWN",
            message: "OTP already sent! Please wait 60 seconds before requesting a new code.",
          },
        },
        429,
      );
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    const purpose = parsed.data.purpose ?? "auth";
    const expiresAtIst = new Date(Date.now() + 15 * 60 * 1000).toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    await db.insert(schema.emailOtps).values({
      email: parsed.data.email,
      otpCode,
      purpose,
      used: false,
      expiresAt: sql`NOW() + interval '15 minutes'`,
    });

    try {
      await sendEmailOtpMail({ to: parsed.data.email, otpCode, purpose, expiresAtIst });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to send OTP email.";
      return c.json({ success: false, error: { code: "EMAIL_SEND_FAILED", message: msg } }, 502);
    }

    return c.json({
      success: true,
      data: {
        sent: true,
        email: parsed.data.email,
        expiresInMinutes: 15,
        expiresAtIst,
      },
    });
  });

  router.post("/auth/verify-email-otp", async (c) => {
    const parsed = z
      .object({
        email: z.string().trim().toLowerCase().email(),
        otpCode: z
          .string()
          .trim()
          .regex(/^\d{6}$/),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Enter a valid 6-digit OTP." },
        },
        400,
      );
    }

    const db = getDb();
    const [matched] = await db
      .select()
      .from(schema.emailOtps)
      .where(
        and(
          eq(schema.emailOtps.email, parsed.data.email),
          eq(schema.emailOtps.otpCode, parsed.data.otpCode),
          eq(schema.emailOtps.used, false),
          sql`${schema.emailOtps.expiresAt} > NOW()`,
        ),
      )
      .orderBy(desc(schema.emailOtps.createdAt))
      .limit(1);

    if (!matched) {
      return c.json(
        {
          success: false,
          error: {
            code: "INVALID_OTP",
            message: "Invalid or expired OTP. Please check your inbox.",
          },
        },
        400,
      );
    }

    await db
      .update(schema.emailOtps)
      .set({ used: true })
      .where(eq(schema.emailOtps.id, matched.id));

    return c.json({ success: true, data: { verified: true } });
  });

  // Check if a phone number or email is already registered in Neon DB (supports linked phone + email)
  router.post("/auth/check-account", async (c) => {
    const parsed = z
      .object({
        phone: z.string().trim().optional(),
        email: z.string().trim().toLowerCase().email().optional(),
      })
      .refine((v) => Boolean(v.phone || v.email), { message: "Provide phone or email." })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid phone or email." } },
        400,
      );
    }

    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));

    const tenantUsers = await db
      .select({
        id: schema.users.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
        phone: schema.users.phone,
      })
      .from(schema.users)
      .where(eq(schema.users.tenantId, tenant.id));

    if (parsed.data.email) {
      const targetEmail = parsed.data.email.toLowerCase();
      const foundByEmail = tenantUsers.find(
        (u) =>
          !u.email.endsWith("@pending.devsamp.local") &&
          u.email.trim().toLowerCase() === targetEmail,
      );
      if (foundByEmail) {
        await Promise.all([
          db
            .update(schema.users)
            .set({ lastLoginAt: new Date() })
            .where(eq(schema.users.id, foundByEmail.id)),
          db.insert(schema.loginLogs).values({
            tenantId: tenant.id,
            userId: foundByEmail.id,
            fullName: foundByEmail.fullName,
            contact: foundByEmail.email,
            method: "email",
          }),
        ]).catch(() => undefined);
      }
      return c.json({
        success: true,
        data: { exists: Boolean(foundByEmail), user: foundByEmail ?? null },
      });
    }

    const normalizedDigits = (parsed.data.phone ?? "").replace(/\D/g, "").slice(-10);
    const foundByPhone = tenantUsers.find(
      (u) => (u.phone ?? "").replace(/\D/g, "").slice(-10) === normalizedDigits,
    );

    if (foundByPhone) {
      await Promise.all([
        db
          .update(schema.users)
          .set({ lastLoginAt: new Date() })
          .where(eq(schema.users.id, foundByPhone.id)),
        db.insert(schema.loginLogs).values({
          tenantId: tenant.id,
          userId: foundByPhone.id,
          fullName: foundByPhone.fullName,
          contact: foundByPhone.phone ?? normalizedDigits,
          method: "phone",
        }),
      ]).catch(() => undefined);
    }

    return c.json({
      success: true,
      data: { exists: Boolean(foundByPhone), user: foundByPhone ?? null },
    });
  });

  // Register a new student account in Neon DB (passwordless OTP flow)
  router.post("/auth/register", async (c) => {
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120),
        phone: z.string().trim().optional(),
        email: z.string().trim().toLowerCase().email().optional(),
      })
      .refine((v) => Boolean(v.phone || v.email), { message: "Provide phone or email." })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Enter your full name and valid contact." },
        },
        400,
      );
    }

    const db = getDb();
    const { tenant } = await resolveDemoActor(
      db,
      c.req.header("x-tenant-code"),
      c.req.header("x-user-id"),
    );
    const digits = (parsed.data.phone ?? "").replace(/\D/g, "").slice(-10);

    // Enforce duplicate prevention on both email and phone
    const existingUsers = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        phone: schema.users.phone,
      })
      .from(schema.users)
      .where(eq(schema.users.tenantId, tenant.id));

    if (parsed.data.email) {
      const dupEmail = existingUsers.find(
        (u) => u.email.toLowerCase() === parsed.data.email!.toLowerCase(),
      );
      if (dupEmail) {
        return c.json(
          {
            success: false,
            error: {
              code: "CONFLICT",
              message: "This email is already registered. Please sign in instead.",
            },
          },
          409,
        );
      }
    }

    if (digits) {
      const dupPhone = existingUsers.find(
        (u) => (u.phone ?? "").replace(/\D/g, "").slice(-10) === digits,
      );
      if (dupPhone) {
        return c.json(
          {
            success: false,
            error: {
              code: "CONFLICT",
              message: "This mobile number is already registered. Please sign in instead.",
            },
          },
          409,
        );
      }
    }

    const placeholderEmail =
      parsed.data.email ?? `student-${digits || Date.now()}@pending.devsamp.local`;

    const [created] = await db
      .insert(schema.users)
      .values({
        tenantId: tenant.id,
        fullName: parsed.data.fullName,
        phone: digits ? `+91 ${digits}` : null,
        email: placeholderEmail,
        role: "student",
        batchName: "CS Foundation — Batch A",
        rollNumber: `DS-2026-${Math.floor(100 + Math.random() * 899)}`,
      })
      .returning({
        id: schema.users.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
        phone: schema.users.phone,
        rollNumber: schema.users.rollNumber,
        batchName: schema.users.batchName,
      });

    return c.json({ success: true, data: created }, 201);
  });

  // 1-Click Magic Auto-Login (used by welcome email link on web & mobile app)
  router.post("/auth/magic-login", async (c) => {
    const parsed = z
      .object({ token: z.string().trim().min(10) })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "INVALID_TOKEN", message: "Invalid auto-login link." } },
        400,
      );
    }

    const payload = verifyMagicLoginToken(parsed.data.token);
    if (!payload) {
      return c.json(
        {
          success: false,
          error: {
            code: "EXPIRED_TOKEN",
            message: "This auto-login link has expired or is invalid.",
          },
        },
        401,
      );
    }

    const db = getDb();
    const { tenant } = await resolveDemoActor(db, payload.tenantCode, payload.userId);
    const [student] = await db
      .select({
        id: schema.users.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
        phone: schema.users.phone,
        rollNumber: schema.users.rollNumber,
        status: schema.users.status,
      })
      .from(schema.users)
      .where(and(eq(schema.users.id, payload.userId), eq(schema.users.tenantId, tenant.id)))
      .limit(1);

    if (!student) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Student account not found." } },
        404,
      );
    }

    const studentEnrollments = await db
      .select({ courseId: schema.enrollments.courseId })
      .from(schema.enrollments)
      .where(
        and(
          eq(schema.enrollments.tenantId, tenant.id),
          eq(schema.enrollments.studentId, student.id),
        ),
      );

    await db
      .update(schema.users)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.users.id, student.id));

    await db.insert(schema.loginLogs).values({
      tenantId: tenant.id,
      userId: student.id,
      fullName: student.fullName,
      contact: student.email,
      method: "magic_link",
    });

    return c.json({
      success: true,
      data: {
        user: student,
        enrolledCoursesCount: studentEnrollments.length,
        defaultCourseId: studentEnrollments[0]?.courseId ?? null,
      },
    });
  });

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
    const { tenant, student } = await resolveDemoActor(
      db,
      c.req.header("x-tenant-code"),
      c.req.header("x-user-id"),
    );
    const requestedCourseId = c.req.header("x-course-id")?.trim();

    const [
      courseRows,
      enrollmentRows,
      liveRows,
      assignmentRows,
      testRows,
      notifRows,
      scheduleRows,
      attendanceRows,
    ] = await Promise.all([
      db.select().from(schema.courses).where(eq(schema.courses.tenantId, tenant.id)),
      db
        .select()
        .from(schema.enrollments)
        .where(
          and(
            eq(schema.enrollments.tenantId, tenant.id),
            eq(schema.enrollments.studentId, student.id),
          ),
        ),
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
      db
        .select()
        .from(schema.attendanceRecords)
        .where(
          and(
            eq(schema.attendanceRecords.tenantId, tenant.id),
            eq(schema.attendanceRecords.studentId, student.id),
          ),
        ),
    ]);

    const enrolledIds = new Set(enrollmentRows.map((e) => e.courseId));
    const enrolledCourses = courseRows.filter((cr) => enrolledIds.has(cr.id));
    const activeCourse =
      (requestedCourseId ? enrolledCourses.find((cr) => cr.id === requestedCourseId) : null) ??
      enrolledCourses[0] ??
      null;

    const latestLessons = activeCourse
      ? await db
          .select()
          .from(schema.lessons)
          .where(
            and(
              eq(schema.lessons.tenantId, tenant.id),
              eq(schema.lessons.courseId, activeCourse.id),
            ),
          )
          .orderBy(desc(schema.lessons.createdAt))
          .limit(5)
      : [];

    const scopedLive = activeCourse ? liveRows.filter((l) => l.courseId === activeCourse.id) : [];
    const scopedAssignments = activeCourse
      ? assignmentRows.filter((a) => a.courseId === activeCourse.id)
      : [];

    const presentCount = attendanceRows.filter((a) => a.status === "present").length;
    const attendancePercent =
      attendanceRows.length > 0 ? Math.round((presentCount / attendanceRows.length) * 100) : 92;
    const completedTests = testRows.filter((t) => t.bestScore !== null);
    const avgTestScore =
      completedTests.length > 0
        ? Math.round(
            completedTests.reduce(
              (sum, t) => sum + Math.round(((t.bestScore ?? 0) / Math.max(1, t.totalMarks)) * 100),
              0,
            ) / completedTests.length,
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
        activeCourse,
        enrolledCount: enrolledCourses.length,
        metrics: {
          progressPercent: activeCourse ? activeCourse.progressPercent : 0,
          pendingTasks: scopedAssignments.filter((a) => a.status === "pending").length,
          dueTests: testRows.filter((t) => t.status !== "completed").length,
          unreadNotifications: notifRows.filter((n) => !n.isRead).length,
        },
        courseOverviewStats: {
          lessonsCompleted: activeCourse?.completedLessons ?? 0,
          totalLessons: activeCourse?.totalLessons ?? 0,
          attendancePercent,
          testsCompleted: completedTests.length,
          avgTestScore,
        },
        latestLessons,
        featuredLiveClass: scopedLive.find((l) => l.status === "live") ?? scopedLive[0] ?? null,
        continueCourses: activeCourse ? [activeCourse] : [],
        todaySchedule: scheduleRows,
        pendingAssignments: scopedAssignments.filter((a) => a.status === "pending"),
        upcomingTests: testRows.filter((t) => t.status !== "completed"),
        announcements: notifRows.slice(0, 4),
      },
    });
  });

  // Single-Course Learning Hub (Syllabus + Lessons + Materials + Assignments + Doubts for active course ONLY)
  router.get("/student/course-learning", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(
      db,
      c.req.header("x-tenant-code"),
      c.req.header("x-user-id"),
    );
    const requestedCourseId = c.req.header("x-course-id")?.trim();

    const enrollmentRows = await db
      .select()
      .from(schema.enrollments)
      .where(
        and(
          eq(schema.enrollments.tenantId, tenant.id),
          eq(schema.enrollments.studentId, student.id),
        ),
      );

    const targetCourseId =
      (requestedCourseId && enrollmentRows.some((e) => e.courseId === requestedCourseId)
        ? requestedCourseId
        : enrollmentRows[0]?.courseId) ?? null;

    if (!targetCourseId) {
      return c.json({
        success: true,
        data: { course: null, lessons: [], materials: [], assignments: [], doubts: [] },
      });
    }

    const [[course], lessons, materials, assignments, doubts] = await Promise.all([
      db
        .select()
        .from(schema.courses)
        .where(and(eq(schema.courses.id, targetCourseId), eq(schema.courses.tenantId, tenant.id)))
        .limit(1),
      db
        .select()
        .from(schema.lessons)
        .where(
          and(eq(schema.lessons.courseId, targetCourseId), eq(schema.lessons.tenantId, tenant.id)),
        )
        .orderBy(asc(schema.lessons.sortOrder)),
      db.select().from(schema.studyMaterials).where(eq(schema.studyMaterials.tenantId, tenant.id)),
      db
        .select()
        .from(schema.assignments)
        .where(
          and(
            eq(schema.assignments.courseId, targetCourseId),
            eq(schema.assignments.tenantId, tenant.id),
          ),
        ),
      db
        .select()
        .from(schema.doubts)
        .where(and(eq(schema.doubts.tenantId, tenant.id), eq(schema.doubts.studentId, student.id)))
        .orderBy(desc(schema.doubts.createdAt)),
    ]);

    const courseMaterials = materials.filter(
      (m) => m.courseId === targetCourseId || m.courseId === null,
    );
    const courseDoubts = course
      ? doubts.filter(
          (d) =>
            d.courseName.toLowerCase() === course.title.toLowerCase() ||
            d.courseName.toLowerCase().includes(course.category.toLowerCase()),
        )
      : doubts;

    return c.json({
      success: true,
      data: {
        course: course ?? null,
        lessons,
        materials: courseMaterials,
        assignments,
        doubts: courseDoubts.length > 0 ? courseDoubts : doubts,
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

  // Live classes (scoped strictly to active courseId when provided)
  router.get("/student/live-classes", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const requestedCourseId = c.req.header("x-course-id")?.trim();
    const rows = await db
      .select()
      .from(schema.liveClasses)
      .where(
        requestedCourseId
          ? and(
              eq(schema.liveClasses.tenantId, tenant.id),
              eq(schema.liveClasses.courseId, requestedCourseId),
            )
          : eq(schema.liveClasses.tenantId, tenant.id),
      );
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

  // Tests (scoped to active course subject/category when x-course-id is provided)
  router.get("/student/tests", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    const requestedCourseId = c.req.header("x-course-id")?.trim();
    const rows = await db.select().from(schema.tests).where(eq(schema.tests.tenantId, tenant.id));
    if (requestedCourseId) {
      const [course] = await db
        .select({ title: schema.courses.title, category: schema.courses.category })
        .from(schema.courses)
        .where(
          and(eq(schema.courses.id, requestedCourseId), eq(schema.courses.tenantId, tenant.id)),
        )
        .limit(1);
      if (course) {
        const matched = rows.filter(
          (t) =>
            t.subjectName.toLowerCase().includes(course.category.toLowerCase()) ||
            course.title.toLowerCase().includes(t.subjectName.toLowerCase()),
        );
        if (matched.length > 0) {
          return c.json({ success: true, data: matched });
        }
      }
    }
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
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Test not found." } },
        404,
      );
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
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid answers payload." },
        },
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
        and(
          eq(schema.feeInvoices.tenantId, tenant.id),
          eq(schema.feeInvoices.studentId, student.id),
        ),
      );
    const pendingAmount = rows
      .filter((r) => r.status === "pending")
      .reduce((sum, r) => sum + r.amountInr, 0);
    const paidAmount = rows
      .filter((r) => r.status === "paid")
      .reduce((sum, r) => sum + r.amountInr, 0);
    return c.json({
      success: true,
      data: { summary: { pendingAmount, paidAmount }, invoices: rows },
    });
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

  router.post("/student/notifications/read-all", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    await db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(eq(schema.notifications.tenantId, tenant.id));
    return c.json({ success: true, data: { updated: true } });
  });

  router.post("/student/notifications/clear-read", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));
    await db
      .delete(schema.notifications)
      .where(
        and(eq(schema.notifications.tenantId, tenant.id), eq(schema.notifications.isRead, true)),
      );
    return c.json({ success: true, data: { cleared: true } });
  });

  // Profile
  router.get("/student/profile", async (c) => {
    const db = getDb();
    const { tenant, student } = await resolveDemoActor(
      db,
      c.req.header("x-tenant-code"),
      c.req.header("x-user-id"),
    );
    return c.json({ success: true, data: { tenant, student } });
  });

  router.patch("/student/profile", async (c) => {
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120).optional(),
        phone: z.string().trim().max(30).optional(),
        email: z.string().trim().toLowerCase().email().optional(),
        batchName: z.string().trim().max(120).optional(),
        guardianName: z.string().trim().max(120).optional(),
        guardianPhone: z.string().trim().max(30).optional(),
        guardianRelation: z.string().trim().max(40).optional(),
        language: z.string().trim().min(2).max(30).optional(),
        notificationsEnabled: z.boolean().optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid profile update." } },
        400,
      );
    }

    const db = getDb();
    const { tenant, student } = await resolveDemoActor(
      db,
      c.req.header("x-tenant-code"),
      c.req.header("x-user-id"),
    );

    const updateData = { ...parsed.data };
    if (updateData.phone) {
      const digits = updateData.phone.replace(/\D/g, "").slice(-10);
      if (digits.length === 10) {
        updateData.phone = `+91 ${digits}`;
      }
    }

    if (updateData.email || updateData.phone) {
      const tenantUsers = await db
        .select({
          id: schema.users.id,
          email: schema.users.email,
          phone: schema.users.phone,
        })
        .from(schema.users)
        .where(eq(schema.users.tenantId, tenant.id));

      if (updateData.email) {
        const targetEmail = updateData.email.toLowerCase();
        const conflict = tenantUsers.find(
          (u) => u.id !== student.id && u.email.trim().toLowerCase() === targetEmail,
        );
        if (conflict) {
          return c.json(
            {
              success: false,
              error: {
                code: "CONFLICT",
                message: "This email is already linked to another account.",
              },
            },
            409,
          );
        }
      }

      if (updateData.phone) {
        const targetDigits = updateData.phone.replace(/\D/g, "").slice(-10);
        const conflict = tenantUsers.find(
          (u) =>
            u.id !== student.id && (u.phone ?? "").replace(/\D/g, "").slice(-10) === targetDigits,
        );
        if (conflict) {
          return c.json(
            {
              success: false,
              error: {
                code: "CONFLICT",
                message: "This mobile number is already linked to another account.",
              },
            },
            409,
          );
        }
      }
    }

    const [updated] = await db
      .update(schema.users)
      .set({ ...updateData, updatedAt: new Date() })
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
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Fill subject and message." },
        },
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

  // Public Student Reviews & Rating System (persisted in Neon DB)
  router.get("/explore/reviews", async (c) => {
    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));

    let rows = await db
      .select()
      .from(schema.studentReviews)
      .where(eq(schema.studentReviews.tenantId, tenant.id))
      .orderBy(desc(schema.studentReviews.createdAt));

    if (rows.length === 0) {
      await db.insert(schema.studentReviews).values([
        {
          tenantId: tenant.id,
          reviewerName: "Aarav Mehta",
          courseTitle: "CS Foundation — Batch A",
          rating: 5,
          comment:
            "Daily live classes, crisp PDF notes, and instant doubt resolution helped me stay consistent every week.",
        },
        {
          tenantId: tenant.id,
          reviewerName: "Priya Sharma",
          courseTitle: "Backend Engineering & SQL",
          rating: 5,
          comment:
            "The mock test analytics and chapter-wise video library feel super smooth on both web and mobile.",
        },
        {
          tenantId: tenant.id,
          reviewerName: "Rohan Verma",
          courseTitle: "System Design & Cloud",
          rating: 4,
          comment:
            "Clear explanations from faculty and well-organized syllabus milestones. Great learning experience!",
        },
      ]);
      rows = await db
        .select()
        .from(schema.studentReviews)
        .where(eq(schema.studentReviews.tenantId, tenant.id))
        .orderBy(desc(schema.studentReviews.createdAt));
    }

    const totalCount = rows.length;
    const avg =
      totalCount > 0
        ? Number((rows.reduce((sum, r) => sum + r.rating, 0) / totalCount).toFixed(1))
        : 5.0;

    return c.json({
      success: true,
      data: {
        averageRating: avg,
        totalCount,
        reviews: rows,
      },
    });
  });

  router.post("/explore/reviews", async (c) => {
    const parsed = z
      .object({
        reviewerName: z.string().trim().min(2).max(80),
        courseTitle: z.string().trim().min(2).max(120).optional(),
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().min(5).max(600),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Enter your name, star rating (1-5), and a short review.",
          },
        },
        400,
      );
    }

    const db = getDb();
    const { tenant } = await resolveDemoActor(db, c.req.header("x-tenant-code"));

    const [created] = await db
      .insert(schema.studentReviews)
      .values({
        tenantId: tenant.id,
        reviewerName: parsed.data.reviewerName,
        courseTitle: parsed.data.courseTitle ?? "DevSamp Coaching",
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      })
      .returning();

    return c.json({ success: true, data: created }, 201);
  });

  return router;
}
