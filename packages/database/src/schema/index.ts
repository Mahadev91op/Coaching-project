import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Multi-tenant coaching platform schema (PostgreSQL / Neon).
 * Every tenant-owned table includes `tenant_id` referencing `tenants.id`.
 */

export const tenants = pgTable("tenants", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  joinCode: text("join_code").notNull().unique(),
  tagline: text("tagline").notNull().default("Connected learning for modern institutes"),
  primaryColor: text("primary_color").notNull().default("#2563EB"),
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull().default("student"),
  phone: text("phone"),
  rollNumber: text("roll_number"),
  batchName: text("batch_name"),
  avatarUrl: text("avatar_url"),
  guardianName: text("guardian_name"),
  guardianPhone: text("guardian_phone"),
  guardianRelation: text("guardian_relation"),
  language: text("language").notNull().default("English"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const courses = pgTable("courses", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  instructorName: text("instructor_name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  progressPercent: integer("progress_percent").notNull().default(0),
  totalLessons: integer("total_lessons").notNull().default(0),
  completedLessons: integer("completed_lessons").notNull().default(0),
  accentColor: text("accent_color").notNull().default("#2563EB"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const lessons = pgTable("lessons", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  courseId: uuid("course_id")
    .notNull()
    .references(() => courses.id, { onDelete: "cascade" }),
  subjectName: text("subject_name").notNull(),
  chapterTitle: text("chapter_title").notNull(),
  title: text("title").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(30),
  videoUrl: text("video_url"),
  notesSummary: text("notes_summary").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(1),
  isCompleted: boolean("is_completed").notNull().default(false),
  isLocked: boolean("is_locked").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const liveClasses = pgTable("live_classes", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  courseId: uuid("course_id")
    .notNull()
    .references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  topic: text("topic").notNull(),
  instructorName: text("instructor_name").notNull(),
  scheduledLabel: text("scheduled_label").notNull(),
  startsInLabel: text("starts_in_label").notNull(),
  roomLabel: text("room_label").notNull().default("Online"),
  status: text("status").notNull().default("upcoming"), // upcoming | live | recorded
  streamUrl: text("stream_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const studyMaterials = pgTable("study_materials", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  courseId: uuid("course_id").references(() => courses.id, { onDelete: "set null" }),
  subjectName: text("subject_name").notNull(),
  title: text("title").notNull(),
  fileType: text("file_type").notNull().default("PDF"),
  fileSizeLabel: text("file_size_label").notNull().default("1.2 MB"),
  externalUrl: text("external_url").notNull(),
  isFavourite: boolean("is_favourite").notNull().default(false),
  isDownloaded: boolean("is_downloaded").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const assignments = pgTable("assignments", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  courseId: uuid("course_id")
    .notNull()
    .references(() => courses.id, { onDelete: "cascade" }),
  subjectName: text("subject_name").notNull(),
  title: text("title").notNull(),
  instructions: text("instructions").notNull(),
  dueDateLabel: text("due_date_label").notNull(),
  status: text("status").notNull().default("pending"), // pending | submitted | graded
  submissionText: text("submission_text"),
  teacherFeedback: text("teacher_feedback"),
  score: integer("score"),
  maxScore: integer("max_score").notNull().default(20),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const doubts = pgTable("doubts", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  courseName: text("course_name").notNull(),
  chapterName: text("chapter_name").notNull(),
  question: text("question").notNull(),
  status: text("status").notNull().default("open"), // open | answered
  teacherName: text("teacher_name"),
  teacherReply: text("teacher_reply"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const tests = pgTable("tests", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  subjectName: text("subject_name").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(20),
  totalQuestions: integer("total_questions").notNull().default(5),
  totalMarks: integer("total_marks").notNull().default(20),
  scheduledLabel: text("scheduled_label").notNull(),
  status: text("status").notNull().default("available"), // available | upcoming | completed
  bestScore: integer("best_score"),
  accuracyPercent: integer("accuracy_percent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const testQuestions = pgTable("test_questions", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  testId: uuid("test_id")
    .notNull()
    .references(() => tests.id, { onDelete: "cascade" }),
  questionText: text("question_text").notNull(),
  optionA: text("option_a").notNull(),
  optionB: text("option_b").notNull(),
  optionC: text("option_c").notNull(),
  optionD: text("option_d").notNull(),
  correctOption: text("correct_option").notNull(), // A | B | C | D
  explanation: text("explanation").notNull(),
  sortOrder: integer("sort_order").notNull().default(1),
});

export const attendanceRecords = pgTable("attendance_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  dateLabel: text("date_label").notNull(),
  subjectName: text("subject_name").notNull(),
  status: text("status").notNull(), // present | absent | late
  remarks: text("remarks"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const timetableSlots = pgTable("timetable_slots", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  dayOfWeek: text("day_of_week").notNull(), // Mon | Tue | Wed | Thu | Fri | Sat
  timeLabel: text("time_label").notNull(),
  subjectName: text("subject_name").notNull(),
  instructorName: text("instructor_name").notNull(),
  roomLabel: text("room_label").notNull(),
  slotType: text("slot_type").notNull().default("lecture"), // lecture | live | lab
  sortOrder: integer("sort_order").notNull().default(1),
});

export const feeInvoices = pgTable("fee_invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  amountInr: integer("amount_inr").notNull(),
  dueDateLabel: text("due_date_label").notNull(),
  status: text("status").notNull().default("pending"), // pending | paid
  receiptNumber: text("receipt_number"),
  paymentMethod: text("payment_method"),
  paidAtLabel: text("paid_at_label"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const certificates = pgTable("certificates", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  issuedDateLabel: text("issued_date_label").notNull(),
  credentialCode: text("credential_code").notNull(),
  category: text("category").notNull().default("certificate"), // certificate | achievement
});

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  category: text("category").notNull().default("announcement"), // announcement | live | assignment | test | fee
  timeLabel: text("time_label").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const supportTickets = pgTable("support_tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("open"), // open | resolved
  reply: text("reply"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
