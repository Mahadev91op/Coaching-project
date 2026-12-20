import { boolean, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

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
  gender: text("gender").notNull().default("unspecified"),
  rollNumber: text("roll_number"),
  batchName: text("batch_name"),
  avatarUrl: text("avatar_url"),
  guardianName: text("guardian_name"),
  guardianPhone: text("guardian_phone"),
  guardianRelation: text("guardian_relation"),
  language: text("language").notNull().default("English"),
  notificationsEnabled: boolean("notifications_enabled").notNull().default(false),
  passwordHash: text("password_hash"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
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
  priceInr: integer("price_inr").notNull().default(2499),
  originalPriceInr: integer("original_price_inr").notNull().default(4999),
  thumbnailUrl: text("thumbnail_url"),
  rating: text("rating").notNull().default("4.8"),
  studentsCount: integer("students_count").notNull().default(1240),
  progressPercent: integer("progress_percent").notNull().default(0),
  totalLessons: integer("total_lessons").notNull().default(0),
  completedLessons: integer("completed_lessons").notNull().default(0),
  accentColor: text("accent_color").notNull().default("#155EEF"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const enrollments = pgTable("enrollments", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  courseId: uuid("course_id")
    .notNull()
    .references(() => courses.id, { onDelete: "cascade" }),
  amountInr: integer("amount_inr").notNull(),
  paymentProvider: text("payment_provider").notNull().default("razorpay_demo"),
  razorpayOrderId: text("razorpay_order_id").notNull(),
  razorpayPaymentId: text("razorpay_payment_id").notNull(),
  paymentMethod: text("payment_method").notNull().default("UPI (Test)"),
  status: text("status").notNull().default("active"),
  assignmentType: text("assignment_type").notNull().default("paid"), // free | paid
  startDate: text("start_date"),
  endDate: text("end_date"),
  progressPercent: integer("progress_percent").notNull().default(0),
  accessEnabled: boolean("access_enabled").notNull().default(true),
  historyJson: text("history_json").notNull().default("[]"),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).defaultNow().notNull(),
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
  chapterTitle: text("chapter_title"),
  title: text("title").notNull(),
  fileType: text("file_type").notNull().default("PDF"),
  fileSizeLabel: text("file_size_label").notNull().default("1.2 MB"),
  externalUrl: text("external_url").notNull(),
  allowDownload: boolean("allow_download").notNull().default(true),
  blockScreenshots: boolean("block_screenshots").notNull().default(false),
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

export const studentReviews = pgTable("student_reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  reviewerName: text("reviewer_name").notNull(),
  courseTitle: text("course_title").notNull().default("DevSamp Coaching"),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const emailOtps = pgTable("email_otps", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull(),
  otpCode: text("otp_code").notNull(),
  purpose: text("purpose").notNull().default("auth"), // auth | verify_email
  used: boolean("used").notNull().default(false),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const loginLogs = pgTable("login_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  contact: text("contact").notNull(),
  method: text("method").notNull().default("phone"), // phone | email
  loggedInAt: timestamp("logged_in_at", { withTimezone: true }).defaultNow().notNull(),
});

export const studentAdmissions = pgTable("student_admissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  studentId: uuid("student_id").references(() => users.id, { onDelete: "set null" }),
  admissionNumber: text("admission_number").notNull(),
  uniqueStudentId: text("unique_student_id").notNull(),
  admissionMode: text("admission_mode").notNull().default("online"), // online | offline
  admissionSource: text("admission_source").notNull().default("Direct Walk-in"),
  admissionDate: text("admission_date").notNull(),
  admissionStatus: text("admission_status").notNull().default("pending"), // pending | approved | rejected
  rejectionReason: text("rejection_reason"),
  profilePhotoUrl: text("profile_photo_url"),
  fullName: text("full_name").notNull(),
  fatherName: text("father_name"),
  motherName: text("mother_name"),
  dateOfBirth: text("date_of_birth"),
  gender: text("gender").notNull().default("unspecified"),
  bloodGroup: text("blood_group"),
  mobileNumber: text("mobile_number").notNull(),
  alternateMobile: text("alternate_mobile"),
  email: text("email"),
  whatsappNumber: text("whatsapp_number"),
  fullAddress: text("full_address"),
  state: text("state"),
  district: text("district"),
  city: text("city"),
  pinCode: text("pin_code"),
  previousSchool: text("previous_school"),
  previousClass: text("previous_class"),
  previousMarks: text("previous_marks"),
  batchName: text("batch_name"),
  courseId: uuid("course_id"),
  documentsJson: text("documents_json").notNull().default("[]"),
  registrationFeeInr: integer("registration_fee_inr").notNull().default(0),
  feePaymentStatus: text("fee_payment_status").notNull().default("pending"), // paid | pending | waived
  paymentMethod: text("payment_method").notNull().default("Cash"),
  receiptNumber: text("receipt_number"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const studentProfileExtensions = pgTable("student_profile_extensions", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  emergencyName: text("emergency_name"),
  emergencyPhone: text("emergency_phone"),
  emergencyRelation: text("emergency_relation"),
  importantRemarks: text("important_remarks"),
  notesJson: text("notes_json").notNull().default("[]"),
  customFieldsJson: text("custom_fields_json").notNull().default("[]"),
  tagsJson: text("tags_json").notNull().default("[]"),
  documentsJson: text("documents_json").notNull().default("[]"),
  editHistoryJson: text("edit_history_json").notNull().default("[]"),
  isVerified: boolean("is_verified").notNull().default(false),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
