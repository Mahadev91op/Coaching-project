/**
 * Typed live API helper for apps/admin-web.
 * Connects directly to Neon PostgreSQL via apps/api.
 */

const DEFAULT_API_BASE = "https://coaching-project-9gri.onrender.com";

export function getAdminApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE;
}

export async function adminApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getAdminApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-tenant-code": "NORTH1",
      ...init?.headers,
    },
  });

  const rawText = await res.text();
  type ApiEnvelope = {
    success?: boolean;
    data?: T;
    error?: { message?: string };
  };
  let json: ApiEnvelope | null = null;

  try {
    json = rawText ? (JSON.parse(rawText) as ApiEnvelope) : null;
  } catch {
    throw new Error(
      `API returned non-JSON response (${res.status}): ${rawText.slice(0, 120) || "Empty response"}`,
    );
  }

  if (!res.ok || !json?.success || json.data === undefined) {
    throw new Error(json?.error?.message ?? `Request failed (${res.status})`);
  }

  return json.data;
}

export interface AdminOverviewPayload {
  tenant: {
    id: string;
    name: string;
    slug: string;
    joinCode: string;
    tagline: string;
  };
  kpis: {
    studentsCount: number;
    coursesCount: number;
    enrollmentsCount: number;
    totalRevenueInr: number;
    pendingFeesInr: number;
    testsCount: number;
    liveClassesCount: number;
    openDoubtsCount: number;
    openTicketsCount: number;
  };
  students: Array<{
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    gender?: string;
    rollNumber: string | null;
    batchName: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
    notificationsEnabled: boolean;
    hasPassword: boolean;
    lastLoginAt: string | null;
    status: string;
    createdAt: string;
  }>;
  loginLogs: Array<{
    id: string;
    userId: string;
    fullName: string;
    contact: string;
    method: string;
    loggedInAt: string;
  }>;
  courses: Array<{
    id: string;
    title: string;
    instructorName: string;
    category: string;
    priceInr: number;
    studentsCount: number;
    totalLessons: number;
    rating: string;
  }>;
  lessons: Array<{
    id: string;
    courseId: string;
    subjectName: string;
    title: string;
    chapterTitle: string;
    durationMinutes: number;
    videoUrl: string | null;
  }>;
  enrollments: Array<{
    id: string;
    studentId: string;
    courseId: string;
    status: string;
  }>;
  feeInvoices: Array<{
    id: string;
    studentId: string;
    title: string;
    amountInr: number;
    dueDateLabel: string;
    status: string;
    paidAtLabel: string | null;
    receiptNumber: string | null;
  }>;
  tests: Array<{
    id: string;
    title: string;
    subjectName: string;
    durationMinutes: number;
    totalMarks: number;
    status: string;
  }>;
  liveClasses: Array<{
    id: string;
    title: string;
    topic: string;
    instructorName: string;
    scheduledLabel: string;
    streamUrl: string | null;
    status: string;
  }>;
  materials: Array<{
    id: string;
    courseId: string | null;
    title: string;
    subjectName: string;
    chapterTitle: string | null;
    externalUrl: string;
    fileSizeLabel: string;
    allowDownload: boolean;
    blockScreenshots: boolean;
  }>;
  assignments: Array<{
    id: string;
    title: string;
    subjectName: string;
    dueDateLabel: string;
    instructions: string;
    status: string;
  }>;
  doubts: Array<{
    id: string;
    courseName: string;
    chapterName: string;
    question: string;
    status: string;
    teacherReply: string | null;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    category: string;
    timeLabel: string;
  }>;
  supportTickets: Array<{
    id: string;
    subject: string;
    message: string;
    status: string;
    reply: string | null;
  }>;
  reviews: Array<{
    id: string;
    reviewerName: string;
    courseTitle: string;
    rating: number;
    comment: string;
  }>;
}
