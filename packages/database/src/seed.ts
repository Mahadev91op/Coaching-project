import { eq } from "drizzle-orm";
import { createDbClient } from "./client.js";
import * as schema from "./schema/index.js";

/**
 * Idempotent demo seed script for live UI preview & testing.
 * Seeds Northbridge Institute (code: NORTH1) and student Aarav Mehta.
 * Usage: node --env-file=.env packages/database/dist/seed.js
 */
async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to run the seed script.");
  }

  const db = createDbClient(databaseUrl);

  const existing = await db
    .select()
    .from(schema.tenants)
    .where(eq(schema.tenants.joinCode, "NORTH1"));

  if (existing.length > 0 && existing[0]) {
    console.info("Demo tenant NORTH1 already exists — skipping duplicate seed.");
    return;
  }

  const [tenant] = await db
    .insert(schema.tenants)
    .values({
      slug: "northbridge-institute",
      name: "Northbridge Institute",
      joinCode: "NORTH1",
      tagline: "Connected learning for modern institutes",
      primaryColor: "#2563EB",
    })
    .returning();

  if (!tenant) throw new Error("Failed to create demo tenant.");

  const [student] = await db
    .insert(schema.users)
    .values({
      tenantId: tenant.id,
      email: "aarav.mehta@northbridge.edu",
      fullName: "Aarav Mehta",
      role: "student",
      phone: "+91 98765 43210",
      rollNumber: "NB-2026-041",
      batchName: "CS Foundation — Batch A",
      guardianName: "Rajesh Mehta",
      guardianPhone: "+91 98765 00112",
      guardianRelation: "Father",
      language: "English",
    })
    .returning();

  if (!student) throw new Error("Failed to create demo student.");

  const [dsaCourse, dbCourse, sysCourse] = await db
    .insert(schema.courses)
    .values([
      {
        tenantId: tenant.id,
        title: "Data Structures & Algorithms",
        instructorName: "Prof. Kavita Rao",
        category: "Core CS",
        description:
          "Master arrays, trees, graphs, dynamic programming, and problem-solving patterns.",
        progressPercent: 78,
        totalLessons: 4,
        completedLessons: 2,
        accentColor: "#2563EB",
      },
      {
        tenantId: tenant.id,
        title: "Database Management Systems",
        instructorName: "Dr. Rohan Kulkarni",
        category: "Backend",
        description:
          "Relational modeling, SQL indexing, ACID transactions, and query optimization.",
        progressPercent: 62,
        totalLessons: 3,
        completedLessons: 1,
        accentColor: "#16A34A",
      },
      {
        tenantId: tenant.id,
        title: "System Design Fundamentals",
        instructorName: "Prof. Ananya Sen",
        category: "Architecture",
        description:
          "Scalability, caching, load balancing, queues, and multi-tenant SaaS patterns.",
        progressPercent: 45,
        totalLessons: 2,
        completedLessons: 0,
        accentColor: "#D97706",
      },
    ])
    .returning();

  if (!dsaCourse || !dbCourse || !sysCourse) throw new Error("Failed to seed courses.");

  await db.insert(schema.lessons).values([
    {
      tenantId: tenant.id,
      courseId: dsaCourse.id,
      subjectName: "DSA",
      chapterTitle: "Chapter 1 · Foundations",
      title: "Time & Space Complexity Analysis",
      durationMinutes: 28,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      notesSummary: "Big-O, Omega, Theta bounds, amortized analysis, and recurrence relations.",
      sortOrder: 1,
      isCompleted: true,
      isLocked: false,
    },
    {
      tenantId: tenant.id,
      courseId: dsaCourse.id,
      subjectName: "DSA",
      chapterTitle: "Chapter 2 · Trees & Graphs",
      title: "Binary Search Trees & Traversals",
      durationMinutes: 35,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      notesSummary: "Inorder, preorder, postorder traversals and balanced BST rotations.",
      sortOrder: 2,
      isCompleted: true,
      isLocked: false,
    },
    {
      tenantId: tenant.id,
      courseId: dsaCourse.id,
      subjectName: "DSA",
      chapterTitle: "Chapter 2 · Trees & Graphs",
      title: "Graph Traversal & Shortest Paths",
      durationMinutes: 42,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      notesSummary: "BFS, DFS, Dijkstra's algorithm with priority queues, and cycle detection.",
      sortOrder: 3,
      isCompleted: false,
      isLocked: false,
    },
    {
      tenantId: tenant.id,
      courseId: dsaCourse.id,
      subjectName: "DSA",
      chapterTitle: "Chapter 3 · Dynamic Programming",
      title: "Memoization & Tabulation Patterns",
      durationMinutes: 48,
      notesSummary: "Unlocks after completing Graph Traversal & Shortest Paths.",
      sortOrder: 4,
      isCompleted: false,
      isLocked: true,
    },
    {
      tenantId: tenant.id,
      courseId: dbCourse.id,
      subjectName: "DBMS",
      chapterTitle: "Chapter 1 · SQL Core",
      title: "Normalization & Schema Design",
      durationMinutes: 32,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      notesSummary: "1NF, 2NF, 3NF, BCNF with practical coaching SaaS examples.",
      sortOrder: 1,
      isCompleted: true,
      isLocked: false,
    },
    {
      tenantId: tenant.id,
      courseId: dbCourse.id,
      subjectName: "DBMS",
      chapterTitle: "Chapter 2 · Performance",
      title: "B-Tree Indexing & Query Plans",
      durationMinutes: 38,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      notesSummary: "EXPLAIN ANALYZE, composite tenant indexes, and covering indexes.",
      sortOrder: 2,
      isCompleted: false,
      isLocked: false,
    },
    {
      tenantId: tenant.id,
      courseId: sysCourse.id,
      subjectName: "System Design",
      chapterTitle: "Chapter 1 · Scaling",
      title: "Caching & Rate Limiting Basics",
      durationMinutes: 40,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      notesSummary: "Read-through cache, TTL invalidation, token bucket, and sliding window.",
      sortOrder: 1,
      isCompleted: false,
      isLocked: false,
    },
  ]);

  await db.insert(schema.liveClasses).values([
    {
      tenantId: tenant.id,
      courseId: dsaCourse.id,
      title: "Data Structures & Algorithms",
      topic: "Graph Traversal & Shortest Paths",
      instructorName: "Prof. Kavita Rao",
      scheduledLabel: "Today · 10:30 AM",
      startsInLabel: "Starts in 12m",
      roomLabel: "Room 304",
      status: "live",
      streamUrl: "https://www.youtube.com/live",
    },
    {
      tenantId: tenant.id,
      courseId: dbCourse.id,
      title: "Database Management Systems",
      topic: "PostgreSQL Transactions & Isolation Levels",
      instructorName: "Dr. Rohan Kulkarni",
      scheduledLabel: "Today · 4:00 PM",
      startsInLabel: "In 5 hrs",
      roomLabel: "Online · YT Live",
      status: "upcoming",
      streamUrl: "https://www.youtube.com/live",
    },
    {
      tenantId: tenant.id,
      courseId: sysCourse.id,
      title: "System Design Fundamentals",
      topic: "Multi-Tenant SaaS Architecture Deep Dive",
      instructorName: "Prof. Ananya Sen",
      scheduledLabel: "Yesterday · 6:00 PM",
      startsInLabel: "Recorded",
      roomLabel: "Recording Available",
      status: "recorded",
      streamUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    },
  ]);

  await db.insert(schema.studyMaterials).values([
    {
      tenantId: tenant.id,
      courseId: dsaCourse.id,
      subjectName: "DSA",
      title: "Graph Algorithms Cheat Sheet",
      fileType: "PDF",
      fileSizeLabel: "2.4 MB",
      externalUrl: "https://drive.google.com/",
      isFavourite: true,
      isDownloaded: true,
    },
    {
      tenantId: tenant.id,
      courseId: dbCourse.id,
      subjectName: "DBMS",
      title: "PostgreSQL Indexing Handbook",
      fileType: "PDF",
      fileSizeLabel: "3.1 MB",
      externalUrl: "https://drive.google.com/",
      isFavourite: false,
      isDownloaded: true,
    },
    {
      tenantId: tenant.id,
      courseId: sysCourse.id,
      subjectName: "System Design",
      title: "Caching Patterns Summary Notes",
      fileType: "PDF",
      fileSizeLabel: "1.8 MB",
      externalUrl: "https://drive.google.com/",
      isFavourite: true,
      isDownloaded: false,
    },
  ]);

  await db.insert(schema.assignments).values([
    {
      tenantId: tenant.id,
      courseId: dsaCourse.id,
      subjectName: "DSA",
      title: "Dijkstra Shortest Path Implementation",
      instructions:
        "Implement Dijkstra using a min-heap and explain time complexity for sparse graphs.",
      dueDateLabel: "Due tomorrow · 11:59 PM",
      status: "pending",
      maxScore: 20,
    },
    {
      tenantId: tenant.id,
      courseId: dbCourse.id,
      subjectName: "DBMS",
      title: "Multi-Tenant Schema Normalization Lab",
      instructions:
        "Design a normalized 3NF schema for batches, students, and attendance with tenant_id indexes.",
      dueDateLabel: "Due in 3 days",
      status: "pending",
      maxScore: 25,
    },
    {
      tenantId: tenant.id,
      courseId: dsaCourse.id,
      subjectName: "DSA",
      title: "Binary Tree Traversal Practice Set",
      instructions: "Solve all 5 traversal problems iteratively without recursion.",
      dueDateLabel: "Submitted · Last week",
      status: "graded",
      submissionText: "Submitted stack-based inorder, preorder, and postorder solutions.",
      teacherFeedback: "Clean implementation! Handle edge case for single-node trees next time.",
      score: 18,
      maxScore: 20,
    },
  ]);

  await db.insert(schema.doubts).values([
    {
      tenantId: tenant.id,
      studentId: student.id,
      courseName: "Data Structures & Algorithms",
      chapterName: "Trees & Graphs",
      question: "When should we prefer Bellman-Ford over Dijkstra for shortest paths?",
      status: "answered",
      teacherName: "Prof. Kavita Rao",
      teacherReply:
        "Use Bellman-Ford whenever edges can have negative weights, since Dijkstra assumes non-negative edge costs.",
    },
    {
      tenantId: tenant.id,
      studentId: student.id,
      courseName: "Database Management Systems",
      chapterName: "Performance",
      question: "Why should tenant_id come first in composite PostgreSQL indexes?",
      status: "open",
    },
  ]);

  const [dsaTest, dbmsTest] = await db
    .insert(schema.tests)
    .values([
      {
        tenantId: tenant.id,
        title: "Graphs & Complexity Quiz",
        subjectName: "DSA",
        durationMinutes: 15,
        totalQuestions: 3,
        totalMarks: 15,
        scheduledLabel: "Available now",
        status: "available",
      },
      {
        tenantId: tenant.id,
        title: "SQL Indexing Mock Test",
        subjectName: "DBMS",
        durationMinutes: 25,
        totalQuestions: 2,
        totalMarks: 10,
        scheduledLabel: "Completed · Dec 14",
        status: "completed",
        bestScore: 8,
        accuracyPercent: 80,
      },
      {
        tenantId: tenant.id,
        title: "System Design Weekly Assessment",
        subjectName: "System Design",
        durationMinutes: 30,
        totalQuestions: 10,
        totalMarks: 40,
        scheduledLabel: "Starts Sunday · 10:00 AM",
        status: "upcoming",
      },
    ])
    .returning();

  if (!dsaTest || !dbmsTest) throw new Error("Failed to seed tests.");

  await db.insert(schema.testQuestions).values([
    {
      tenantId: tenant.id,
      testId: dsaTest.id,
      questionText: "What is the time complexity of BFS on a graph with V vertices and E edges?",
      optionA: "O(V)",
      optionB: "O(V + E)",
      optionC: "O(V × E)",
      optionD: "O(log V)",
      correctOption: "B",
      explanation: "BFS visits every vertex and explores every adjacency edge once: O(V + E).",
      sortOrder: 1,
    },
    {
      tenantId: tenant.id,
      testId: dsaTest.id,
      questionText: "Which data structure is primarily used to implement DFS iteratively?",
      optionA: "Queue",
      optionB: "Min-Heap",
      optionC: "Stack",
      optionD: "Trie",
      correctOption: "C",
      explanation: "DFS explores as deep as possible along each branch using LIFO order (a stack).",
      sortOrder: 2,
    },
    {
      tenantId: tenant.id,
      testId: dsaTest.id,
      questionText: "Dijkstra's algorithm fails when the graph contains:",
      optionA: "Cycles",
      optionB: "Disconnected nodes",
      optionC: "Negative edge weights",
      optionD: "Duplicate edges",
      correctOption: "C",
      explanation: "Greedy relaxation assumes adding an edge never decreases total path cost.",
      sortOrder: 3,
    },
    {
      tenantId: tenant.id,
      testId: dbmsTest.id,
      questionText: "Which index type is default in PostgreSQL?",
      optionA: "Hash",
      optionB: "B-Tree",
      optionC: "GIN",
      optionD: "BRIN",
      correctOption: "B",
      explanation: "PostgreSQL creates B-Tree indexes by default for equality and range queries.",
      sortOrder: 1,
    },
    {
      tenantId: tenant.id,
      testId: dbmsTest.id,
      questionText: "What does the 'I' in ACID stand for?",
      optionA: "Indexing",
      optionB: "Isolation",
      optionC: "Integrity",
      optionD: "Immutability",
      correctOption: "B",
      explanation: "Isolation ensures concurrent transactions do not interfere inconsistently.",
      sortOrder: 2,
    },
  ]);

  await db.insert(schema.attendanceRecords).values([
    {
      tenantId: tenant.id,
      studentId: student.id,
      dateLabel: "Dec 18, 2026",
      subjectName: "DSA",
      status: "present",
      remarks: "On time",
    },
    {
      tenantId: tenant.id,
      studentId: student.id,
      dateLabel: "Dec 17, 2026",
      subjectName: "DBMS",
      status: "present",
      remarks: "On time",
    },
    {
      tenantId: tenant.id,
      studentId: student.id,
      dateLabel: "Dec 16, 2026",
      subjectName: "System Design",
      status: "late",
      remarks: "Joined 10m late",
    },
    {
      tenantId: tenant.id,
      studentId: student.id,
      dateLabel: "Dec 15, 2026",
      subjectName: "DSA",
      status: "present",
      remarks: "On time",
    },
    {
      tenantId: tenant.id,
      studentId: student.id,
      dateLabel: "Dec 14, 2026",
      subjectName: "DBMS",
      status: "absent",
      remarks: "Prior leave",
    },
  ]);

  await db.insert(schema.timetableSlots).values([
    {
      tenantId: tenant.id,
      dayOfWeek: "Mon",
      timeLabel: "10:30 AM",
      subjectName: "Data Structures & Algorithms",
      instructorName: "Prof. Kavita Rao",
      roomLabel: "Room 304",
      slotType: "live",
      sortOrder: 1,
    },
    {
      tenantId: tenant.id,
      dayOfWeek: "Mon",
      timeLabel: "4:00 PM",
      subjectName: "Database Management Systems",
      instructorName: "Dr. Rohan Kulkarni",
      roomLabel: "YT Live",
      slotType: "live",
      sortOrder: 2,
    },
    {
      tenantId: tenant.id,
      dayOfWeek: "Tue",
      timeLabel: "9:30 AM",
      subjectName: "System Design Fundamentals",
      instructorName: "Prof. Ananya Sen",
      roomLabel: "Room 201",
      slotType: "lecture",
      sortOrder: 1,
    },
    {
      tenantId: tenant.id,
      dayOfWeek: "Wed",
      timeLabel: "10:30 AM",
      subjectName: "DSA Problem Solving Lab",
      instructorName: "Prof. Kavita Rao",
      roomLabel: "Lab 2",
      slotType: "lab",
      sortOrder: 1,
    },
    {
      tenantId: tenant.id,
      dayOfWeek: "Thu",
      timeLabel: "11:00 AM",
      subjectName: "PostgreSQL Performance",
      instructorName: "Dr. Rohan Kulkarni",
      roomLabel: "Room 304",
      slotType: "lecture",
      sortOrder: 1,
    },
    {
      tenantId: tenant.id,
      dayOfWeek: "Fri",
      timeLabel: "5:00 PM",
      subjectName: "Doubt Clearing Session",
      instructorName: "Prof. Kavita Rao",
      roomLabel: "YT Live",
      slotType: "live",
      sortOrder: 1,
    },
  ]);

  await db.insert(schema.feeInvoices).values([
    {
      tenantId: tenant.id,
      studentId: student.id,
      title: "Semester 2 Tuition Fee (Installment 2)",
      amountInr: 12500,
      dueDateLabel: "Due Dec 28, 2026",
      status: "pending",
    },
    {
      tenantId: tenant.id,
      studentId: student.id,
      title: "Semester 2 Tuition Fee (Installment 1)",
      amountInr: 12500,
      dueDateLabel: "Paid Nov 04, 2026",
      status: "paid",
      receiptNumber: "NB-RCP-2026-0192",
      paymentMethod: "UPI (Demo)",
      paidAtLabel: "Nov 04, 2026 · 02:14 PM",
    },
  ]);

  await db.insert(schema.certificates).values([
    {
      tenantId: tenant.id,
      studentId: student.id,
      title: "DSA Foundations Distinction",
      issuedDateLabel: "Nov 2026",
      credentialCode: "NB-CERT-8841",
      category: "certificate",
    },
    {
      tenantId: tenant.id,
      studentId: student.id,
      title: "14-Day Study Streak",
      issuedDateLabel: "Dec 2026",
      credentialCode: "NB-ACH-0014",
      category: "achievement",
    },
  ]);

  await db.insert(schema.notifications).values([
    {
      tenantId: tenant.id,
      title: "Live Class Starting Soon",
      body: "Graph Traversal & Shortest Paths with Prof. Kavita Rao starts at 10:30 AM in Room 304.",
      category: "live",
      timeLabel: "10m ago",
      isRead: false,
    },
    {
      tenantId: tenant.id,
      title: "Assignment Due Tomorrow",
      body: "Submit Dijkstra Shortest Path Implementation before 11:59 PM tomorrow.",
      category: "assignment",
      timeLabel: "2h ago",
      isRead: false,
    },
    {
      tenantId: tenant.id,
      title: "New Study Notes Uploaded",
      body: "PostgreSQL Indexing Handbook PDF is now available under Study Materials.",
      category: "announcement",
      timeLabel: "Yesterday",
      isRead: true,
    },
  ]);

  await db.insert(schema.supportTickets).values([
    {
      tenantId: tenant.id,
      studentId: student.id,
      subject: "Live class audio clarity feedback",
      message: "Yesterday's recording had slightly low mic volume in the first 5 minutes.",
      status: "resolved",
      reply:
        "Thank you Aarav! Our studio team has adjusted the microphone gain for upcoming sessions.",
    },
  ]);

  console.info("Successfully seeded Northbridge Institute demo data into Neon PostgreSQL.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
