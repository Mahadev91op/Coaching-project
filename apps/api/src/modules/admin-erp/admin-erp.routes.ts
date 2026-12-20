import crypto from "node:crypto";
import { Hono } from "hono";
import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { createDbClient, schema } from "@devsamp/database";
import {
  isDeliverableStudentEmail,
  sendStudentNoticeMail,
} from "../student-portal/email-otp.service.js";
import {
  createMagicLoginToken,
  getStudentMagicLoginUrl,
} from "../student-portal/magic-link.service.js";

const STUDENT_STATUSES = [
  "active",
  "inactive",
  "pending",
  "completed",
  "suspended",
  "dropped",
] as const;

const STUDENT_GENDERS = ["male", "female", "other", "unspecified"] as const;

async function trySendStudentEmail(params: {
  email?: string | null;
  studentName: string;
  subject: string;
  heading: string;
  body: string;
  actionLabel?: string;
  actionUrl?: string;
}): Promise<boolean> {
  if (!isDeliverableStudentEmail(params.email)) return false;
  try {
    await sendStudentNoticeMail({
      to: params.email,
      studentName: params.studentName,
      subject: params.subject,
      heading: params.heading,
      body: params.body,
      actionLabel: params.actionLabel,
      actionUrl: params.actionUrl,
    });
    return true;
  } catch (err) {
    console.warn("Student notice email skipped:", err instanceof Error ? err.message : err);
    return false;
  }
}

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
    c.header("Cache-Control", "no-store");
    return c.json(responseBody);
  });

  // --- STUDENT DASHBOARD ANALYTICS (REAL-TIME FROM NEON) ---
  router.get("/students/dashboard", async (c) => {
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [students, courses, enrollments] = await Promise.all([
      db
        .select({
          id: schema.users.id,
          fullName: schema.users.fullName,
          email: schema.users.email,
          batchName: schema.users.batchName,
          gender: schema.users.gender,
          status: schema.users.status,
          createdAt: schema.users.createdAt,
        })
        .from(schema.users)
        .where(and(eq(schema.users.tenantId, tenant.id), eq(schema.users.role, "student"))),
      db
        .select({ id: schema.courses.id, title: schema.courses.title })
        .from(schema.courses)
        .where(eq(schema.courses.tenantId, tenant.id)),
      db
        .select({
          studentId: schema.enrollments.studentId,
          courseId: schema.enrollments.courseId,
        })
        .from(schema.enrollments)
        .where(eq(schema.enrollments.tenantId, tenant.id)),
    ]);

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const statusCount = (target: string) =>
      students.filter((s) => s.status.toLowerCase() === target).length;

    const counts = {
      total: students.length,
      active: statusCount("active"),
      inactive: statusCount("inactive"),
      newAdmissions: students.filter((s) => new Date(s.createdAt) >= thirtyDaysAgo).length,
      pending: statusCount("pending"),
      completed: statusCount("completed"),
      suspended: statusCount("suspended"),
      dropped: statusCount("dropped"),
    };

    // Batch-wise breakdown
    const batchMap = new Map<string, { batchName: string; count: number; activeCount: number }>();
    for (const s of students) {
      const name = s.batchName?.trim() || "Unassigned Batch";
      const cur = batchMap.get(name) ?? { batchName: name, count: 0, activeCount: 0 };
      cur.count += 1;
      if (s.status.toLowerCase() === "active") cur.activeCount += 1;
      batchMap.set(name, cur);
    }
    const batchBreakdown = Array.from(batchMap.values()).sort((a, b) => b.count - a.count);

    // Course-wise breakdown
    const courseCounts = new Map<string, number>();
    const enrolledStudentIds = new Set<string>();
    for (const e of enrollments) {
      enrolledStudentIds.add(e.studentId);
      courseCounts.set(e.courseId, (courseCounts.get(e.courseId) ?? 0) + 1);
    }
    const courseBreakdown = courses
      .map((course) => ({
        courseId: course.id,
        title: course.title,
        enrolledCount: courseCounts.get(course.id) ?? 0,
      }))
      .sort((a, b) => b.enrolledCount - a.enrolledCount);

    // Gender-wise breakdown
    const genderMap = new Map<string, number>();
    for (const s of students) {
      const g = (s.gender || "unspecified").toLowerCase();
      genderMap.set(g, (genderMap.get(g) ?? 0) + 1);
    }
    const genderBreakdown = STUDENT_GENDERS.map((g) => ({
      gender: g,
      count: genderMap.get(g) ?? 0,
    }));

    // Monthly Admission Graph (last 6 months)
    const monthlyAdmissions: Array<{ monthKey: string; label: string; count: number }> = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      const count = students.filter((s) => {
        const created = new Date(s.createdAt);
        return created.getFullYear() === d.getFullYear() && created.getMonth() === d.getMonth();
      }).length;
      monthlyAdmissions.push({ monthKey, label, count });
    }

    const currentMonthCount = monthlyAdmissions[monthlyAdmissions.length - 1]?.count ?? 0;
    const previousMonthCount = monthlyAdmissions[monthlyAdmissions.length - 2]?.count ?? 0;
    const growthPercent =
      previousMonthCount > 0
        ? Math.round(((currentMonthCount - previousMonthCount) / previousMonthCount) * 100)
        : currentMonthCount > 0
          ? 100
          : 0;

    const activeRatePercent =
      counts.total > 0 ? Math.round((counts.active / counts.total) * 100) : 0;
    const completionRatePercent =
      counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

    c.header("Cache-Control", "no-store");
    return c.json({
      success: true,
      data: {
        counts,
        courses,
        courseBreakdown,
        genderBreakdown,
        monthlyAdmissions,
        growthAnalytics: {
          currentMonthCount,
          previousMonthCount,
          growthPercent,
          activeRatePercent,
          completionRatePercent,
          enrolledStudentsCount: enrolledStudentIds.size,
        },
      },
    });
  });

  // --- PAGINATED STUDENTS LIST (100K+ SCALE READY) ---
  router.get("/students", async (c) => {
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const page = Math.max(1, Number(c.req.query("page") ?? 1) || 1);
    const limit = Math.min(100, Math.max(10, Number(c.req.query("limit") ?? 25) || 25));
    const search = (c.req.query("search") ?? "").trim();
    const status = (c.req.query("status") ?? "all").trim().toLowerCase();
    const courseId = (c.req.query("courseId") ?? "all").trim();

    const conditions = [eq(schema.users.tenantId, tenant.id), eq(schema.users.role, "student")];

    if (status !== "all") {
      conditions.push(eq(schema.users.status, status));
    }

    if (search.length > 0) {
      const pattern = `%${search}%`;
      const searchCond = or(
        ilike(schema.users.fullName, pattern),
        ilike(schema.users.email, pattern),
        ilike(schema.users.phone, pattern),
        ilike(schema.users.rollNumber, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    }

    if (courseId !== "all") {
      const enrolledRows = await db
        .select({ studentId: schema.enrollments.studentId })
        .from(schema.enrollments)
        .where(
          and(
            eq(schema.enrollments.tenantId, tenant.id),
            eq(schema.enrollments.courseId, courseId),
          ),
        );
      const ids = enrolledRows.map((r) => r.studentId);
      if (ids.length === 0) {
        c.header("Cache-Control", "no-store");
        return c.json({
          success: true,
          data: {
            students: [],
            pagination: { page, limit, total: 0, totalPages: 1 },
          },
        });
      }
      conditions.push(inArray(schema.users.id, ids));
    }

    const whereClause = and(...conditions);
    const [countRow] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(schema.users)
      .where(whereClause);

    const total = countRow?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    const rawStudents = await db
      .select({
        id: schema.users.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
        phone: schema.users.phone,
        gender: schema.users.gender,
        rollNumber: schema.users.rollNumber,
        batchName: schema.users.batchName,
        guardianName: schema.users.guardianName,
        guardianPhone: schema.users.guardianPhone,
        notificationsEnabled: schema.users.notificationsEnabled,
        lastLoginAt: schema.users.lastLoginAt,
        status: schema.users.status,
        createdAt: schema.users.createdAt,
        passwordHash: schema.users.passwordHash,
      })
      .from(schema.users)
      .where(whereClause)
      .orderBy(desc(schema.users.createdAt))
      .limit(limit)
      .offset(offset);

    const pageStudentIds = rawStudents.map((s) => s.id);
    const [pageEnrollments, courses] =
      pageStudentIds.length > 0
        ? await Promise.all([
            db
              .select({
                studentId: schema.enrollments.studentId,
                courseId: schema.enrollments.courseId,
                status: schema.enrollments.status,
              })
              .from(schema.enrollments)
              .where(
                and(
                  eq(schema.enrollments.tenantId, tenant.id),
                  inArray(schema.enrollments.studentId, pageStudentIds),
                ),
              ),
            db
              .select({ id: schema.courses.id, title: schema.courses.title })
              .from(schema.courses)
              .where(eq(schema.courses.tenantId, tenant.id)),
          ])
        : [[], []];

    const courseMap = new Map(courses.map((cr) => [cr.id, cr.title]));
    const studentCourses = new Map<string, Array<{ courseId: string; title: string }>>();
    for (const e of pageEnrollments) {
      const list = studentCourses.get(e.studentId) ?? [];
      list.push({ courseId: e.courseId, title: courseMap.get(e.courseId) ?? "Course" });
      studentCourses.set(e.studentId, list);
    }

    const students = rawStudents.map(({ passwordHash, ...rest }) => ({
      ...rest,
      hasPassword: Boolean(passwordHash),
      enrolledCourses: studentCourses.get(rest.id) ?? [],
    }));

    c.header("Cache-Control", "no-store");
    return c.json({
      success: true,
      data: {
        students,
        pagination: { page: safePage, limit, total, totalPages },
      },
    });
  });

  // --- STUDENTS & DIRECT PASSWORD CONTROL (NO OTP) ---
  router.post("/students", async (c) => {
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120),
        email: z.string().trim().toLowerCase().email(),
        phone: z.string().trim().max(25).optional(),
        gender: z.enum(STUDENT_GENDERS).optional(),
        batchName: z.string().trim().max(120).optional(),
        status: z.enum(STUDENT_STATUSES).optional(),
        activeDate: z.string().trim().max(30).optional(),
        password: z.string().min(6).max(100).optional(),
        sendWelcomeEmail: z.boolean().optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid student details." },
        },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const createdAt = parsed.data.activeDate ? new Date(parsed.data.activeDate) : new Date();
    const [created] = await db
      .insert(schema.users)
      .values({
        tenantId: tenant.id,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        gender: parsed.data.gender ?? "unspecified",
        batchName: parsed.data.batchName ?? null,
        status: parsed.data.status ?? "active",
        rollNumber: `DS-2026-${Math.floor(1000 + Math.random() * 8999)}`,
        passwordHash: parsed.data.password ? hashAdminSetPassword(parsed.data.password) : null,
        createdAt: Number.isNaN(createdAt.getTime()) ? new Date() : createdAt,
        role: "student",
      })
      .returning();

    let emailSent = false;
    if (created && parsed.data.sendWelcomeEmail !== false) {
      const magicToken = createMagicLoginToken(created.id, tenant.joinCode);
      const magicUrl = getStudentMagicLoginUrl(magicToken);
      const passwordLine = parsed.data.password
        ? `\nPassword: ${parsed.data.password}`
        : "\nSign in via the 1-click button below (no OTP or password needed).";
      emailSent = await trySendStudentEmail({
        email: created.email,
        studentName: created.fullName,
        subject: `Welcome to ${tenant.name} — Your Login & Auto-Sign-In Link`,
        heading: "Your Student Account is Ready",
        body: `Your student profile (Student ID: ${created.rollNumber ?? "Assigned"}) is ready.\nEmail: ${created.email}${passwordLine}\n\nClick the button below to automatically open your DevSamp App or Website without entering any OTP or password:`,
        actionLabel: "Auto-Login to App / Website",
        actionUrl: magicUrl,
      });
    }

    return c.json({ success: true, data: { ...created, emailSent } }, 201);
  });

  router.patch("/students/:id", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120).optional(),
        email: z.string().trim().toLowerCase().email().optional(),
        phone: z.string().trim().max(30).optional(),
        gender: z.enum(STUDENT_GENDERS).optional(),
        batchName: z.string().trim().max(120).optional(),
        guardianName: z.string().trim().max(120).optional(),
        guardianPhone: z.string().trim().max(30).optional(),
        status: z.enum(STUDENT_STATUSES).optional(),
        activeDate: z.string().trim().max(30).optional(),
        notifyStudent: z.boolean().optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid student update." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [existing] = await db
      .select({ status: schema.users.status })
      .from(schema.users)
      .where(and(eq(schema.users.id, id), eq(schema.users.tenantId, tenant.id)))
      .limit(1);

    const { notifyStudent, activeDate, ...updateFields } = parsed.data;
    const activeDateParsed = activeDate ? new Date(activeDate) : null;
    const [updated] = await db
      .update(schema.users)
      .set({
        ...updateFields,
        ...(activeDateParsed && !Number.isNaN(activeDateParsed.getTime())
          ? { createdAt: activeDateParsed }
          : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(schema.users.id, id), eq(schema.users.tenantId, tenant.id)))
      .returning();

    if (!updated) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Student not found." } },
        404,
      );
    }

    let emailSent = false;
    const statusChanged =
      Boolean(parsed.data.status) && existing && existing.status !== parsed.data.status;
    if (statusChanged && notifyStudent !== false) {
      const nextStatus = parsed.data.status!;
      const statusMessages: Record<string, { subject: string; heading: string; body: string }> = {
        active: {
          subject: `${tenant.name}: Your student account is Active`,
          heading: "Account Activated / Approved",
          body: `Your student account in batch "${updated.batchName ?? "General"}" is now ACTIVE. You have full access to classes, tests, and materials.`,
        },
        suspended: {
          subject: `${tenant.name}: Important Notice — Account Suspended`,
          heading: "Account Temporarily Suspended",
          body: "Your student portal access has been temporarily suspended by the institute administration. Please contact the institute office for assistance.",
        },
        completed: {
          subject: `${tenant.name}: Congratulations on Course Completion`,
          heading: "Program Completed",
          body: "Your student status has been updated to COMPLETED. Congratulations on finishing your batch!",
        },
        dropped: {
          subject: `${tenant.name}: Admission Status Updated`,
          heading: "Status Updated to Dropped",
          body: "Your enrollment status has been marked as DROPPED by the institute administration. Reach out to support if this was unexpected.",
        },
        inactive: {
          subject: `${tenant.name}: Account Marked Inactive`,
          heading: "Account Status: Inactive",
          body: "Your student account has been marked INACTIVE. Contact your coordinator to reactivate.",
        },
        pending: {
          subject: `${tenant.name}: Admission Pending Verification`,
          heading: "Admission Under Review",
          body: "Your admission status is currently PENDING review by the institute administration.",
        },
      };
      const msg = statusMessages[nextStatus];
      if (msg) {
        emailSent = await trySendStudentEmail({
          email: updated.email,
          studentName: updated.fullName,
          ...msg,
        });
      }
    }

    return c.json({ success: true, data: { ...updated, emailSent } });
  });

  // Admin power: Set or change student password directly WITHOUT OTP
  router.post("/students/:id/password", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        newPassword: z.string().min(6).max(100),
        notifyStudent: z.boolean().optional(),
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
      .returning({
        id: schema.users.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
      });

    if (!updated) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Student not found." } },
        404,
      );
    }

    let emailSent = false;
    if (parsed.data.notifyStudent !== false) {
      emailSent = await trySendStudentEmail({
        email: updated.email,
        studentName: updated.fullName,
        subject: `${tenant.name}: Your Student Portal Password Was Updated`,
        heading: "Password Updated by Institute Admin",
        body: "Your DevSamp Student Portal password was updated by your institute administrator. If you did not expect this change, please contact your institute office.",
      });
    }

    return c.json({ success: true, data: { updated: true, emailSent, student: updated } });
  });

  // Direct Admin -> Student important email + in-app notification
  router.post("/students/:id/notify", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        subject: z.string().trim().min(3).max(160),
        message: z.string().trim().min(5).max(2000),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Subject and message are required." },
        },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [student] = await db
      .select({
        id: schema.users.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
      })
      .from(schema.users)
      .where(and(eq(schema.users.id, id), eq(schema.users.tenantId, tenant.id)))
      .limit(1);

    if (!student) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Student not found." } },
        404,
      );
    }

    await db.insert(schema.notifications).values({
      tenantId: tenant.id,
      title: parsed.data.subject,
      body: parsed.data.message,
      category: "Admin Notice",
      timeLabel: "Just now",
      isRead: false,
    });

    const emailSent = await trySendStudentEmail({
      email: student.email,
      studentName: student.fullName,
      subject: `${tenant.name}: ${parsed.data.subject}`,
      heading: parsed.data.subject,
      body: parsed.data.message,
    });

    return c.json({ success: true, data: { notified: true, emailSent } });
  });

  router.post("/enrollments", async (c) => {
    const parsed = z
      .object({
        studentId: z.string().uuid(),
        courseId: z.string().uuid(),
        assignmentType: z.enum(["free", "paid"]).optional(),
        amountInr: z.number().int().min(0).max(500_000).optional(),
        paymentMethod: z.string().trim().max(60).optional(),
        startDate: z.string().trim().max(30).optional(),
        endDate: z.string().trim().max(30).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Select student and course." },
        },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [course] = await db
      .select()
      .from(schema.courses)
      .where(
        and(eq(schema.courses.id, parsed.data.courseId), eq(schema.courses.tenantId, tenant.id)),
      )
      .limit(1);

    const [student] = await db
      .select({ id: schema.users.id, fullName: schema.users.fullName, email: schema.users.email })
      .from(schema.users)
      .where(and(eq(schema.users.id, parsed.data.studentId), eq(schema.users.tenantId, tenant.id)))
      .limit(1);

    if (!course || !student) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Student or course not found." } },
        404,
      );
    }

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

    if (existing && existing.status !== "cancelled") {
      return c.json({ success: true, data: existing });
    }

    const assignmentType = parsed.data.assignmentType ?? "free";
    const amountInr = assignmentType === "free" ? 0 : (parsed.data.amountInr ?? course.priceInr);
    const startDate = parsed.data.startDate || new Date().toISOString().slice(0, 10);
    const defaultEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const endDate = parsed.data.endDate || defaultEnd;
    const paymentId = `ADM-PAY-${Date.now()}`;
    const paymentMethod =
      assignmentType === "free" ? "Free Assignment" : parsed.data.paymentMethod || "UPI / Cash";

    const historyEntry = {
      id: crypto.randomUUID(),
      action: assignmentType === "free" ? "Free Course Assigned" : "Paid Course Assigned",
      note: `Enrolled in "${course.title}" (${startDate} to ${endDate}) · ₹${amountInr}`,
      at: new Date().toISOString(),
    };

    const [created] = await db
      .insert(schema.enrollments)
      .values({
        tenantId: tenant.id,
        studentId: parsed.data.studentId,
        courseId: parsed.data.courseId,
        amountInr,
        assignmentType,
        paymentProvider: assignmentType === "free" ? "admin_free" : "admin_paid",
        razorpayOrderId: `ADM-ORD-${Date.now()}`,
        razorpayPaymentId: paymentId,
        paymentMethod,
        status: "active",
        startDate,
        endDate,
        progressPercent: 0,
        accessEnabled: true,
        historyJson: JSON.stringify([historyEntry]),
      })
      .returning();

    if (assignmentType === "paid" && amountInr > 0) {
      await db.insert(schema.feeInvoices).values({
        tenantId: tenant.id,
        studentId: student.id,
        title: `Course Enrollment — ${course.title}`,
        amountInr,
        dueDateLabel: startDate,
        status: "paid",
        paymentMethod,
        receiptNumber: `RCPT-${Date.now().toString().slice(-6)}`,
      });
    }

    const emailSent = await trySendStudentEmail({
      email: student.email,
      studentName: student.fullName,
      subject: `${tenant.name}: Enrolled in ${course.title}`,
      heading: "Course Enrollment Confirmed",
      body: `You have been enrolled in "${course.title}" (${startDate} to ${endDate}). Access is now active in your Student Portal.`,
    });

    return c.json({ success: true, data: { ...created, emailSent } }, 201);
  });

  router.patch("/enrollments/:id", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        action: z
          .enum(["change", "upgrade", "transfer", "renew", "complete", "cancel", "update"])
          .optional(),
        newCourseId: z.string().uuid().optional(),
        amountInr: z.number().int().min(0).max(500_000).optional(),
        startDate: z.string().trim().max(30).optional(),
        endDate: z.string().trim().max(30).optional(),
        progressPercent: z.number().int().min(0).max(100).optional(),
        accessEnabled: z.boolean().optional(),
        status: z.enum(["active", "completed", "cancelled", "expired", "suspended"]).optional(),
        note: z.string().trim().max(300).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid enrollment update." },
        },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [existing] = await db
      .select()
      .from(schema.enrollments)
      .where(and(eq(schema.enrollments.id, id), eq(schema.enrollments.tenantId, tenant.id)))
      .limit(1);

    if (!existing) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Enrollment not found." } },
        404,
      );
    }

    const d = parsed.data;
    const action = d.action ?? "update";
    const prevHistory: Array<{ id: string; action: string; note: string; at: string }> = (() => {
      try {
        return existing.historyJson
          ? (JSON.parse(existing.historyJson) as Array<{
              id: string;
              action: string;
              note: string;
              at: string;
            }>)
          : [];
      } catch {
        return [];
      }
    })();

    const updates: Record<string, unknown> = {};
    let historyLabel = "Enrollment Updated";
    let historyNote = d.note || "Enrollment details updated";

    if ((action === "change" || action === "upgrade" || action === "transfer") && d.newCourseId) {
      const [targetCourse] = await db
        .select({ id: schema.courses.id, title: schema.courses.title })
        .from(schema.courses)
        .where(and(eq(schema.courses.id, d.newCourseId), eq(schema.courses.tenantId, tenant.id)))
        .limit(1);
      updates.courseId = d.newCourseId;
      if (d.amountInr !== undefined) updates.amountInr = d.amountInr;
      historyLabel =
        action === "upgrade"
          ? "Course Upgraded"
          : action === "transfer"
            ? "Course Transferred"
            : "Course Changed";
      historyNote = `Moved to "${targetCourse?.title ?? d.newCourseId}"${d.note ? ` · ${d.note}` : ""}`;
    } else if (action === "renew") {
      const nextEnd =
        d.endDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      updates.endDate = nextEnd;
      updates.status = "active";
      updates.accessEnabled = true;
      historyLabel = "Course Renewed";
      historyNote = `Renewed until ${nextEnd}`;
    } else if (action === "complete") {
      updates.status = "completed";
      updates.progressPercent = 100;
      historyLabel = "Course Completed";
      historyNote = "Marked 100% completed by Admin";
    } else if (action === "cancel") {
      updates.status = "cancelled";
      updates.accessEnabled = false;
      historyLabel = "Enrollment Cancelled";
      historyNote = d.note || "Cancelled by Admin";
    } else {
      if (d.startDate !== undefined) updates.startDate = d.startDate;
      if (d.endDate !== undefined) updates.endDate = d.endDate;
      if (d.progressPercent !== undefined) updates.progressPercent = d.progressPercent;
      if (d.accessEnabled !== undefined) updates.accessEnabled = d.accessEnabled;
      if (d.status !== undefined) updates.status = d.status;
    }

    const nextHistory = [
      {
        id: crypto.randomUUID(),
        action: historyLabel,
        note: historyNote,
        at: new Date().toISOString(),
      },
      ...prevHistory,
    ].slice(0, 40);

    updates.historyJson = JSON.stringify(nextHistory);

    const [updated] = await db
      .update(schema.enrollments)
      .set(updates)
      .where(eq(schema.enrollments.id, id))
      .returning();

    const [student] = await db
      .select({ fullName: schema.users.fullName, email: schema.users.email })
      .from(schema.users)
      .where(eq(schema.users.id, existing.studentId))
      .limit(1);

    let emailSent = false;
    if (
      student &&
      ["upgrade", "transfer", "change", "renew", "cancel", "complete"].includes(action)
    ) {
      emailSent = await trySendStudentEmail({
        email: student.email,
        studentName: student.fullName,
        subject: `${tenant.name}: ${historyLabel}`,
        heading: historyLabel,
        body: `${historyNote}. Check your DevSamp Student Portal for updated course access.`,
      });
    }

    return c.json({ success: true, data: { ...updated, emailSent } });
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
          parsed.data.description ??
          "Structured live & recorded coaching program with weekly tests.",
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
        subjectName: z.string().trim().min(2).max(80).optional(),
        title: z.string().trim().min(2).max(160),
        chapterTitle: z.string().trim().min(2).max(120),
        durationMinutes: z.number().int().min(1).max(300).optional(),
        videoUrl: z.string().trim().url().optional(),
        notesSummary: z.string().trim().max(400).optional(),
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
        subjectName: parsed.data.subjectName || "Core Curriculum",
        title: parsed.data.title,
        chapterTitle: parsed.data.chapterTitle,
        durationMinutes: parsed.data.durationMinutes ?? 30,
        videoUrl: parsed.data.videoUrl ?? "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        notesSummary: parsed.data.notesSummary ?? "",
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
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid invoice details." },
        },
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
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid live class details." },
        },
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
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid status." } },
        400,
      );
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
        courseId: z.string().uuid().optional().or(z.literal("")),
        title: z.string().trim().min(3).max(160),
        subjectName: z.string().trim().min(2).max(80),
        chapterTitle: z.string().trim().max(120).optional(),
        externalUrl: z.string().trim().url().optional(),
        fileSizeLabel: z.string().trim().max(30).optional(),
        allowDownload: z.boolean().optional(),
        blockScreenshots: z.boolean().optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid material." } },
        400,
      );
    }
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [created] = await db
      .insert(schema.studyMaterials)
      .values({
        tenantId: tenant.id,
        courseId: parsed.data.courseId || null,
        title: parsed.data.title,
        subjectName: parsed.data.subjectName,
        chapterTitle: parsed.data.chapterTitle?.trim() || null,
        externalUrl: parsed.data.externalUrl ?? "https://drive.google.com/",
        fileSizeLabel: parsed.data.fileSizeLabel ?? "2.4 MB PDF",
        allowDownload: parsed.data.allowDownload ?? true,
        blockScreenshots: parsed.data.blockScreenshots ?? false,
      })
      .returning();
    return c.json({ success: true, data: created }, 201);
  });

  router.patch("/materials/:id", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        allowDownload: z.boolean().optional(),
        blockScreenshots: z.boolean().optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid update." } },
        400,
      );
    }
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [updated] = await db
      .update(schema.studyMaterials)
      .set(parsed.data)
      .where(and(eq(schema.studyMaterials.id, id), eq(schema.studyMaterials.tenantId, tenant.id)))
      .returning();
    return c.json({ success: true, data: updated });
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
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid assignment." } },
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
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid test." } },
        400,
      );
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
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Enter an answer." } },
        400,
      );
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
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Enter a reply." } },
        400,
      );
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

  // --- 2. STUDENT REGISTRATION & ADMISSIONS (PAGINATED FOR 100K+ SCALE) ---
  router.get("/admissions", async (c) => {
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const page = Math.max(1, Number(c.req.query("page") ?? 1) || 1);
    const limit = Math.min(100, Math.max(10, Number(c.req.query("limit") ?? 25) || 25));
    const search = (c.req.query("search") ?? "").trim();
    const status = (c.req.query("status") ?? "all").trim().toLowerCase();
    const mode = (c.req.query("mode") ?? "all").trim().toLowerCase();

    const [allSummaryRows] = await Promise.all([
      db
        .select({
          admissionStatus: schema.studentAdmissions.admissionStatus,
          admissionMode: schema.studentAdmissions.admissionMode,
          feePaymentStatus: schema.studentAdmissions.feePaymentStatus,
          registrationFeeInr: schema.studentAdmissions.registrationFeeInr,
        })
        .from(schema.studentAdmissions)
        .where(eq(schema.studentAdmissions.tenantId, tenant.id)),
    ]);

    const summary = {
      total: allSummaryRows.length,
      pending: allSummaryRows.filter((r) => r.admissionStatus === "pending").length,
      approved: allSummaryRows.filter((r) => r.admissionStatus === "approved").length,
      rejected: allSummaryRows.filter((r) => r.admissionStatus === "rejected").length,
      onlineCount: allSummaryRows.filter((r) => r.admissionMode === "online").length,
      offlineCount: allSummaryRows.filter((r) => r.admissionMode === "offline").length,
      totalFeeCollectedInr: allSummaryRows
        .filter((r) => r.feePaymentStatus === "paid")
        .reduce((acc, r) => acc + r.registrationFeeInr, 0),
    };

    const conditions = [eq(schema.studentAdmissions.tenantId, tenant.id)];
    if (status !== "all") conditions.push(eq(schema.studentAdmissions.admissionStatus, status));
    if (mode !== "all") conditions.push(eq(schema.studentAdmissions.admissionMode, mode));
    if (search.length > 0) {
      const pattern = `%${search}%`;
      const cond = or(
        ilike(schema.studentAdmissions.fullName, pattern),
        ilike(schema.studentAdmissions.admissionNumber, pattern),
        ilike(schema.studentAdmissions.uniqueStudentId, pattern),
        ilike(schema.studentAdmissions.mobileNumber, pattern),
        ilike(schema.studentAdmissions.email, pattern),
      );
      if (cond) conditions.push(cond);
    }

    const whereClause = and(...conditions);
    const [countRow] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(schema.studentAdmissions)
      .where(whereClause);

    const filteredTotal = countRow?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    const rows = await db
      .select()
      .from(schema.studentAdmissions)
      .where(whereClause)
      .orderBy(desc(schema.studentAdmissions.createdAt))
      .limit(limit)
      .offset(offset);

    const courses = await db
      .select({
        id: schema.courses.id,
        title: schema.courses.title,
        priceInr: schema.courses.priceInr,
      })
      .from(schema.courses)
      .where(eq(schema.courses.tenantId, tenant.id));

    c.header("Cache-Control", "no-store");
    return c.json({
      success: true,
      data: {
        summary,
        courses,
        admissions: rows,
        pagination: { page: safePage, limit, total: filteredTotal, totalPages },
      },
    });
  });

  router.post("/admissions", async (c) => {
    const parsed = z
      .object({
        studentId: z.string().uuid().optional(),
        fullName: z.string().trim().min(2).max(120).optional(),
        mobileNumber: z.string().trim().min(6).max(25).optional(),
        email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
        fatherName: z.string().trim().max(120).optional(),
        dateOfBirth: z.string().trim().max(30).optional(),
        gender: z.enum(STUDENT_GENDERS).optional(),
        fullAddress: z.string().trim().max(400).optional(),
        admissionMode: z.enum(["online", "offline"]).optional(),
        admissionSource: z.string().trim().max(80).optional(),
        admissionDate: z.string().trim().max(30).optional(),
        admissionStatus: z.enum(["pending", "approved", "rejected"]).optional(),
        courseId: z.string().uuid().optional().or(z.literal("")),
        registrationFeeInr: z.number().int().min(0).max(500_000).optional(),
        feePaymentStatus: z.enum(["paid", "pending", "waived"]).optional(),
        paymentMethod: z.string().trim().max(60).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (
      !parsed.success ||
      (!parsed.data.studentId && (!parsed.data.fullName || !parsed.data.mobileNumber))
    ) {
      return c.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Select a registered student and course.",
          },
        },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const d = parsed.data;
    const randCode = Math.floor(1000 + Math.random() * 9000);
    const year = new Date().getFullYear();
    const admissionNumber = `ADM-${year}-${randCode}`;

    let studentUser:
      | {
          id: string;
          fullName: string;
          email: string;
          phone: string | null;
          gender: string;
          rollNumber: string | null;
        }
      | undefined;

    if (d.studentId) {
      const [found] = await db
        .select({
          id: schema.users.id,
          fullName: schema.users.fullName,
          email: schema.users.email,
          phone: schema.users.phone,
          gender: schema.users.gender,
          rollNumber: schema.users.rollNumber,
        })
        .from(schema.users)
        .where(and(eq(schema.users.id, d.studentId), eq(schema.users.tenantId, tenant.id)))
        .limit(1);

      if (!found) {
        return c.json(
          { success: false, error: { code: "NOT_FOUND", message: "Selected student not found." } },
          404,
        );
      }
      studentUser = found;
      await db
        .update(schema.users)
        .set({ status: "active", updatedAt: new Date() })
        .where(eq(schema.users.id, found.id));
    }

    const uniqueStudentId = studentUser?.rollNumber || `DS-STU-${randCode}`;
    const resolvedName = studentUser?.fullName ?? d.fullName!;
    const resolvedMobile = studentUser?.phone ?? d.mobileNumber ?? "N/A";
    const resolvedEmail = studentUser?.email ?? d.email ?? "";
    const resolvedGender =
      (studentUser?.gender as (typeof STUDENT_GENDERS)[number]) ?? d.gender ?? "unspecified";

    const [courseRow] = d.courseId
      ? await db
          .select({
            id: schema.courses.id,
            title: schema.courses.title,
            priceInr: schema.courses.priceInr,
          })
          .from(schema.courses)
          .where(and(eq(schema.courses.id, d.courseId), eq(schema.courses.tenantId, tenant.id)))
          .limit(1)
      : [];

    const isFree = (d.paymentMethod ?? "").toLowerCase().includes("free");
    const feeInr =
      d.registrationFeeInr !== undefined
        ? d.registrationFeeInr
        : isFree
          ? 0
          : (courseRow?.priceInr ?? 0);
    const feeStatus = isFree ? "waived" : (d.feePaymentStatus ?? "paid");
    const receiptNumber = `RCPT-ADM-${year}-${randCode}`;
    const status = d.admissionStatus ?? "approved";

    if (!studentUser) {
      const studentEmail =
        resolvedEmail && resolvedEmail.length > 0
          ? resolvedEmail
          : `${resolvedMobile.replace(/\D/g, "") || randCode}@phone.devsamp.local`;
      const [createdUser] = await db
        .insert(schema.users)
        .values({
          tenantId: tenant.id,
          fullName: resolvedName,
          email: studentEmail,
          phone: resolvedMobile,
          gender: resolvedGender,
          rollNumber: uniqueStudentId,
          guardianName: d.fatherName || null,
          status: "active",
          role: "student",
        })
        .returning({
          id: schema.users.id,
          fullName: schema.users.fullName,
          email: schema.users.email,
          phone: schema.users.phone,
          gender: schema.users.gender,
          rollNumber: schema.users.rollNumber,
        });
      studentUser = createdUser;
    }

    const [created] = await db
      .insert(schema.studentAdmissions)
      .values({
        tenantId: tenant.id,
        studentId: studentUser?.id ?? null,
        admissionNumber,
        uniqueStudentId,
        admissionMode:
          d.admissionMode ??
          ((d.paymentMethod ?? "").toLowerCase().includes("online") ? "online" : "offline"),
        admissionSource: d.admissionSource || d.paymentMethod || "Admission Desk",
        admissionDate: d.admissionDate || new Date().toISOString().slice(0, 10),
        admissionStatus: status,
        fullName: resolvedName,
        fatherName: d.fatherName || null,
        dateOfBirth: d.dateOfBirth || null,
        gender: resolvedGender,
        mobileNumber: resolvedMobile,
        email: resolvedEmail || null,
        fullAddress: d.fullAddress || null,
        courseId: d.courseId || null,
        registrationFeeInr: feeInr,
        feePaymentStatus: feeStatus,
        paymentMethod: d.paymentMethod || "Online (Auto-Enroll)",
        receiptNumber,
      })
      .returning();

    if (studentUser && feeInr > 0) {
      await db.insert(schema.feeInvoices).values({
        tenantId: tenant.id,
        studentId: studentUser.id,
        title: courseRow
          ? `Course Admission — ${courseRow.title} (${admissionNumber})`
          : `Admission Registration (${admissionNumber})`,
        amountInr: feeInr,
        dueDateLabel: d.admissionDate || new Date().toISOString().slice(0, 10),
        status: "paid",
        paymentMethod: d.paymentMethod || "Online (Auto-Enroll)",
        receiptNumber,
      });
    }

    if (studentUser && d.courseId) {
      const [existingEnroll] = await db
        .select({ id: schema.enrollments.id })
        .from(schema.enrollments)
        .where(
          and(
            eq(schema.enrollments.tenantId, tenant.id),
            eq(schema.enrollments.studentId, studentUser.id),
            eq(schema.enrollments.courseId, d.courseId),
          ),
        )
        .limit(1);

      if (!existingEnroll) {
        const startDate = d.admissionDate || new Date().toISOString().slice(0, 10);
        await db.insert(schema.enrollments).values({
          tenantId: tenant.id,
          studentId: studentUser.id,
          courseId: d.courseId,
          amountInr: feeInr,
          assignmentType: isFree ? "free" : "paid",
          paymentProvider: "admission_desk",
          razorpayOrderId: `ADM_${admissionNumber}`,
          razorpayPaymentId: receiptNumber,
          paymentMethod: d.paymentMethod || "Online (Auto-Enroll)",
          status: "active",
          startDate,
          accessEnabled: true,
          historyJson: JSON.stringify([
            {
              id: crypto.randomUUID(),
              action: "Auto-Enrolled via Admission",
              note: `${courseRow?.title ?? "Course"} (${d.paymentMethod || "Online"}) · ₹${feeInr}`,
              at: new Date().toISOString(),
            },
          ]),
        });
      }
    }

    const emailSent = await trySendStudentEmail({
      email: resolvedEmail,
      studentName: resolvedName,
      subject: `${tenant.name}: Course Admission Confirmed (${admissionNumber})`,
      heading: `Admission & Course Enrollment Confirmed — ${admissionNumber}`,
      body: `You have been enrolled in "${courseRow?.title ?? "your selected course"}" (${d.paymentMethod || "Online"}) with Receipt ${receiptNumber}. Your Student Portal access is active!`,
    });

    return c.json({ success: true, data: { ...created, emailSent } }, 201);
  });

  router.post("/admissions/:id/approve", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [updated] = await db
      .update(schema.studentAdmissions)
      .set({
        admissionStatus: "approved",
        rejectionReason: null,
        updatedAt: new Date(),
      })
      .where(
        and(eq(schema.studentAdmissions.id, id), eq(schema.studentAdmissions.tenantId, tenant.id)),
      )
      .returning();

    if (!updated) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Admission not found." } },
        404,
      );
    }

    if (updated.studentId) {
      await db
        .update(schema.users)
        .set({ status: "active", updatedAt: new Date() })
        .where(and(eq(schema.users.id, updated.studentId), eq(schema.users.tenantId, tenant.id)));
    }

    const emailSent = await trySendStudentEmail({
      email: updated.email,
      studentName: updated.fullName,
      subject: `${tenant.name}: Admission Approved (${updated.admissionNumber})`,
      heading: "Congratulations! Your Admission is Approved",
      body: `Your admission (${updated.admissionNumber}, Student ID: ${updated.uniqueStudentId}) has been APPROVED for batch "${updated.batchName ?? "General"}". You now have active access to the DevSamp Student Portal.`,
    });

    return c.json({ success: true, data: { ...updated, emailSent } });
  });

  router.post("/admissions/:id/reject", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({ reason: z.string().trim().min(2).max(400).optional() })
      .safeParse(await c.req.json().catch(() => ({})));

    const reason =
      parsed.success && parsed.data.reason
        ? parsed.data.reason
        : "Documents or criteria incomplete";
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [updated] = await db
      .update(schema.studentAdmissions)
      .set({
        admissionStatus: "rejected",
        rejectionReason: reason,
        updatedAt: new Date(),
      })
      .where(
        and(eq(schema.studentAdmissions.id, id), eq(schema.studentAdmissions.tenantId, tenant.id)),
      )
      .returning();

    if (!updated) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Admission not found." } },
        404,
      );
    }

    if (updated.studentId) {
      await db
        .update(schema.users)
        .set({ status: "inactive", updatedAt: new Date() })
        .where(and(eq(schema.users.id, updated.studentId), eq(schema.users.tenantId, tenant.id)));
    }

    const emailSent = await trySendStudentEmail({
      email: updated.email,
      studentName: updated.fullName,
      subject: `${tenant.name}: Admission Status Update (${updated.admissionNumber})`,
      heading: "Admission Application Update",
      body: `Your admission application (${updated.admissionNumber}) was not approved at this time. Reason: ${reason}. Please contact the institute office for assistance.`,
    });

    return c.json({ success: true, data: { ...updated, emailSent } });
  });

  router.patch("/admissions/:id", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        documentsJson: z.string().optional(),
        feePaymentStatus: z.enum(["paid", "pending", "waived"]).optional(),
        paymentMethod: z.string().trim().max(60).optional(),
        registrationFeeInr: z.number().int().min(0).max(500_000).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid update." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [existing] = await db
      .select()
      .from(schema.studentAdmissions)
      .where(
        and(eq(schema.studentAdmissions.id, id), eq(schema.studentAdmissions.tenantId, tenant.id)),
      )
      .limit(1);

    if (!existing) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Admission not found." } },
        404,
      );
    }

    const nextFeeStatus = parsed.data.feePaymentStatus ?? existing.feePaymentStatus;
    const nextReceipt =
      nextFeeStatus === "paid" && !existing.receiptNumber
        ? `RCPT-ADM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
        : existing.receiptNumber;

    const [updated] = await db
      .update(schema.studentAdmissions)
      .set({
        ...parsed.data,
        receiptNumber: nextReceipt,
        updatedAt: new Date(),
      })
      .where(
        and(eq(schema.studentAdmissions.id, id), eq(schema.studentAdmissions.tenantId, tenant.id)),
      )
      .returning();

    return c.json({ success: true, data: updated });
  });

  // --- 3. STUDENT PROFILE MANAGEMENT (360° PROFILE, ID CARD, QR, HISTORY, VERIFY) ---
  router.get("/students/:id/profile", async (c) => {
    const id = c.req.param("id");
    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));

    const [studentRow] = await db
      .select()
      .from(schema.users)
      .where(and(eq(schema.users.id, id), eq(schema.users.tenantId, tenant.id)))
      .limit(1);

    if (!studentRow) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Student not found." } },
        404,
      );
    }

    const { passwordHash: _pw, ...student } = studentRow;

    const [admissionRows, extRows, studentEnrollments, courses, invoices, attendanceRows] =
      await Promise.all([
        db
          .select()
          .from(schema.studentAdmissions)
          .where(
            and(
              eq(schema.studentAdmissions.tenantId, tenant.id),
              eq(schema.studentAdmissions.studentId, id),
            ),
          )
          .limit(1),
        db
          .select()
          .from(schema.studentProfileExtensions)
          .where(
            and(
              eq(schema.studentProfileExtensions.tenantId, tenant.id),
              eq(schema.studentProfileExtensions.studentId, id),
            ),
          )
          .limit(1),
        db
          .select()
          .from(schema.enrollments)
          .where(
            and(eq(schema.enrollments.tenantId, tenant.id), eq(schema.enrollments.studentId, id)),
          ),
        db
          .select({
            id: schema.courses.id,
            title: schema.courses.title,
            category: schema.courses.category,
            priceInr: schema.courses.priceInr,
          })
          .from(schema.courses)
          .where(eq(schema.courses.tenantId, tenant.id)),
        db
          .select()
          .from(schema.feeInvoices)
          .where(
            and(eq(schema.feeInvoices.tenantId, tenant.id), eq(schema.feeInvoices.studentId, id)),
          ),
        db
          .select()
          .from(schema.attendanceRecords)
          .where(
            and(
              eq(schema.attendanceRecords.tenantId, tenant.id),
              eq(schema.attendanceRecords.studentId, id),
            ),
          ),
      ]);

    const admission = admissionRows[0] ?? null;
    const ext = extRows[0] ?? null;
    const courseMap = new Map(courses.map((cr) => [cr.id, cr]));
    const enrolledCourses = studentEnrollments.map((e) => ({
      enrollmentId: e.id,
      courseId: e.courseId,
      title: courseMap.get(e.courseId)?.title ?? "Course",
      category: courseMap.get(e.courseId)?.category ?? "General",
      enrolledAt: e.enrolledAt,
      status: e.status,
      assignmentType: e.assignmentType,
      amountInr: e.amountInr,
      paymentProvider: e.paymentProvider,
      paymentMethod: e.paymentMethod,
      razorpayPaymentId: e.razorpayPaymentId,
      startDate: e.startDate,
      endDate: e.endDate,
      progressPercent: e.progressPercent,
      accessEnabled: e.accessEnabled,
      historyJson: e.historyJson,
    }));

    const presentCount = attendanceRows.filter((a) => a.status === "present").length;
    const attendancePercent =
      attendanceRows.length > 0 ? Math.round((presentCount / attendanceRows.length) * 100) : 100;

    c.header("Cache-Control", "no-store");
    return c.json({
      success: true,
      data: {
        tenant,
        student,
        admission,
        extension: ext ?? {
          studentId: id,
          emergencyName: null,
          emergencyPhone: null,
          emergencyRelation: null,
          importantRemarks: null,
          notesJson: "[]",
          customFieldsJson: "[]",
          tagsJson: "[]",
          documentsJson: admission?.documentsJson ?? "[]",
          editHistoryJson: "[]",
          isVerified: false,
          verifiedAt: null,
        },
        enrolledCourses,
        allCourses: courses,
        fees: {
          paidInr: invoices
            .filter((i) => i.status === "paid")
            .reduce((sum, i) => sum + i.amountInr, 0),
          pendingInr: invoices
            .filter((i) => i.status !== "paid")
            .reduce((sum, i) => sum + i.amountInr, 0),
          invoicesCount: invoices.length,
        },
        attendance: {
          total: attendanceRows.length,
          present: presentCount,
          percent: attendancePercent,
        },
      },
    });
  });

  router.patch("/students/:id/profile", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120).optional(),
        email: z.string().trim().toLowerCase().email().optional(),
        phone: z.string().trim().max(30).optional(),
        gender: z.enum(STUDENT_GENDERS).optional(),
        batchName: z.string().trim().max(120).optional(),
        avatarUrl: z.string().trim().max(500_000).optional(),
        guardianName: z.string().trim().max(120).optional(),
        guardianPhone: z.string().trim().max(30).optional(),
        guardianRelation: z.string().trim().max(60).optional(),
        status: z.enum(STUDENT_STATUSES).optional(),
        // Admission/Personal fields
        fatherName: z.string().trim().max(120).optional(),
        motherName: z.string().trim().max(120).optional(),
        dateOfBirth: z.string().trim().max(30).optional(),
        bloodGroup: z.string().trim().max(15).optional(),
        alternateMobile: z.string().trim().max(30).optional(),
        whatsappNumber: z.string().trim().max(30).optional(),
        fullAddress: z.string().trim().max(400).optional(),
        city: z.string().trim().max(80).optional(),
        district: z.string().trim().max(80).optional(),
        state: z.string().trim().max(80).optional(),
        pinCode: z.string().trim().max(12).optional(),
        // Extension fields
        emergencyName: z.string().trim().max(120).optional(),
        emergencyPhone: z.string().trim().max(30).optional(),
        emergencyRelation: z.string().trim().max(60).optional(),
        importantRemarks: z.string().trim().max(2000).optional(),
        notesJson: z.string().optional(),
        customFieldsJson: z.string().optional(),
        tagsJson: z.string().optional(),
        documentsJson: z.string().optional(),
        editSummary: z.string().trim().max(200).optional(),
      })
      .safeParse(await c.req.json().catch(() => ({})));

    if (!parsed.success) {
      return c.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid profile update." } },
        400,
      );
    }

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const d = parsed.data;

    // 1. Update core user fields
    const userFields: Record<string, unknown> = { updatedAt: new Date() };
    if (d.fullName !== undefined) userFields.fullName = d.fullName;
    if (d.email !== undefined) userFields.email = d.email;
    if (d.phone !== undefined) userFields.phone = d.phone;
    if (d.gender !== undefined) userFields.gender = d.gender;
    if (d.batchName !== undefined) userFields.batchName = d.batchName;
    if (d.avatarUrl !== undefined) userFields.avatarUrl = d.avatarUrl;
    if (d.guardianName !== undefined) userFields.guardianName = d.guardianName;
    if (d.guardianPhone !== undefined) userFields.guardianPhone = d.guardianPhone;
    if (d.guardianRelation !== undefined) userFields.guardianRelation = d.guardianRelation;
    if (d.status !== undefined) userFields.status = d.status;

    const [updatedUser] = await db
      .update(schema.users)
      .set(userFields)
      .where(and(eq(schema.users.id, id), eq(schema.users.tenantId, tenant.id)))
      .returning({ id: schema.users.id, fullName: schema.users.fullName });

    if (!updatedUser) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Student not found." } },
        404,
      );
    }

    // 2. Sync linked admission record if present
    const admissionFields: Record<string, unknown> = { updatedAt: new Date() };
    if (d.fullName !== undefined) admissionFields.fullName = d.fullName;
    if (d.email !== undefined) admissionFields.email = d.email;
    if (d.phone !== undefined) admissionFields.mobileNumber = d.phone;
    if (d.gender !== undefined) admissionFields.gender = d.gender;
    if (d.batchName !== undefined) admissionFields.batchName = d.batchName;
    if (d.avatarUrl !== undefined) admissionFields.profilePhotoUrl = d.avatarUrl;
    if (d.fatherName !== undefined) admissionFields.fatherName = d.fatherName;
    if (d.motherName !== undefined) admissionFields.motherName = d.motherName;
    if (d.dateOfBirth !== undefined) admissionFields.dateOfBirth = d.dateOfBirth;
    if (d.bloodGroup !== undefined) admissionFields.bloodGroup = d.bloodGroup;
    if (d.alternateMobile !== undefined) admissionFields.alternateMobile = d.alternateMobile;
    if (d.whatsappNumber !== undefined) admissionFields.whatsappNumber = d.whatsappNumber;
    if (d.fullAddress !== undefined) admissionFields.fullAddress = d.fullAddress;
    if (d.city !== undefined) admissionFields.city = d.city;
    if (d.district !== undefined) admissionFields.district = d.district;
    if (d.state !== undefined) admissionFields.state = d.state;
    if (d.pinCode !== undefined) admissionFields.pinCode = d.pinCode;
    if (d.documentsJson !== undefined) admissionFields.documentsJson = d.documentsJson;

    if (Object.keys(admissionFields).length > 1) {
      await db
        .update(schema.studentAdmissions)
        .set(admissionFields)
        .where(
          and(
            eq(schema.studentAdmissions.tenantId, tenant.id),
            eq(schema.studentAdmissions.studentId, id),
          ),
        );
    }

    // 3. Upsert extension + append edit history
    const [existingExt] = await db
      .select()
      .from(schema.studentProfileExtensions)
      .where(
        and(
          eq(schema.studentProfileExtensions.tenantId, tenant.id),
          eq(schema.studentProfileExtensions.studentId, id),
        ),
      )
      .limit(1);

    const prevHistory: Array<{ id: string; summary: string; editedBy: string; editedAt: string }> =
      (() => {
        try {
          return existingExt?.editHistoryJson
            ? (JSON.parse(existingExt.editHistoryJson) as Array<{
                id: string;
                summary: string;
                editedBy: string;
                editedAt: string;
              }>)
            : [];
        } catch {
          return [];
        }
      })();

    const nextHistory = [
      {
        id: crypto.randomUUID(),
        summary: d.editSummary || "Updated student profile details",
        editedBy: "Institute Admin",
        editedAt: new Date().toISOString(),
      },
      ...prevHistory,
    ].slice(0, 40);

    if (existingExt) {
      await db
        .update(schema.studentProfileExtensions)
        .set({
          emergencyName: d.emergencyName ?? existingExt.emergencyName,
          emergencyPhone: d.emergencyPhone ?? existingExt.emergencyPhone,
          emergencyRelation: d.emergencyRelation ?? existingExt.emergencyRelation,
          importantRemarks: d.importantRemarks ?? existingExt.importantRemarks,
          notesJson: d.notesJson ?? existingExt.notesJson,
          customFieldsJson: d.customFieldsJson ?? existingExt.customFieldsJson,
          tagsJson: d.tagsJson ?? existingExt.tagsJson,
          documentsJson: d.documentsJson ?? existingExt.documentsJson,
          editHistoryJson: JSON.stringify(nextHistory),
          updatedAt: new Date(),
        })
        .where(eq(schema.studentProfileExtensions.id, existingExt.id));
    } else {
      await db.insert(schema.studentProfileExtensions).values({
        tenantId: tenant.id,
        studentId: id,
        emergencyName: d.emergencyName ?? null,
        emergencyPhone: d.emergencyPhone ?? null,
        emergencyRelation: d.emergencyRelation ?? null,
        importantRemarks: d.importantRemarks ?? null,
        notesJson: d.notesJson ?? "[]",
        customFieldsJson: d.customFieldsJson ?? "[]",
        tagsJson: d.tagsJson ?? "[]",
        documentsJson: d.documentsJson ?? "[]",
        editHistoryJson: JSON.stringify(nextHistory),
      });
    }

    return c.json({ success: true, data: { updated: true } });
  });

  router.post("/students/:id/verify", async (c) => {
    const id = c.req.param("id");
    const parsed = z
      .object({ verified: z.boolean() })
      .safeParse(await c.req.json().catch(() => ({})));
    const verified = parsed.success ? parsed.data.verified : true;

    const { db, tenant } = await resolveTenant(c.req.header("x-tenant-code"));
    const [student] = await db
      .select({
        id: schema.users.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
        rollNumber: schema.users.rollNumber,
      })
      .from(schema.users)
      .where(and(eq(schema.users.id, id), eq(schema.users.tenantId, tenant.id)))
      .limit(1);

    if (!student) {
      return c.json(
        { success: false, error: { code: "NOT_FOUND", message: "Student not found." } },
        404,
      );
    }

    const [existingExt] = await db
      .select()
      .from(schema.studentProfileExtensions)
      .where(
        and(
          eq(schema.studentProfileExtensions.tenantId, tenant.id),
          eq(schema.studentProfileExtensions.studentId, id),
        ),
      )
      .limit(1);

    const prevHistory: Array<{ id: string; summary: string; editedBy: string; editedAt: string }> =
      (() => {
        try {
          return existingExt?.editHistoryJson
            ? (JSON.parse(existingExt.editHistoryJson) as Array<{
                id: string;
                summary: string;
                editedBy: string;
                editedAt: string;
              }>)
            : [];
        } catch {
          return [];
        }
      })();

    const nextHistory = [
      {
        id: crypto.randomUUID(),
        summary: verified ? "Profile marked VERIFIED" : "Profile verification removed",
        editedBy: "Institute Admin",
        editedAt: new Date().toISOString(),
      },
      ...prevHistory,
    ].slice(0, 40);

    const verifiedAt = verified ? new Date() : null;
    if (existingExt) {
      await db
        .update(schema.studentProfileExtensions)
        .set({
          isVerified: verified,
          verifiedAt,
          editHistoryJson: JSON.stringify(nextHistory),
          updatedAt: new Date(),
        })
        .where(eq(schema.studentProfileExtensions.id, existingExt.id));
    } else {
      await db.insert(schema.studentProfileExtensions).values({
        tenantId: tenant.id,
        studentId: id,
        isVerified: verified,
        verifiedAt,
        editHistoryJson: JSON.stringify(nextHistory),
      });
    }

    let emailSent = false;
    if (verified) {
      emailSent = await trySendStudentEmail({
        email: student.email,
        studentName: student.fullName,
        subject: `${tenant.name}: Your Student Profile is Verified`,
        heading: "Student Profile Verified",
        body: `Your student profile (ID: ${student.rollNumber ?? student.id}) has been verified by ${tenant.name}. Your digital ID card and profile are now active.`,
      });
    }

    return c.json({ success: true, data: { isVerified: verified, verifiedAt, emailSent } });
  });

  return router;
}
