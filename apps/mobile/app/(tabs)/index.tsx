import React from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AnimatedPressable,
  AnimatedProgressBar,
  FadeSlideIn,
  PulseDot,
  SkeletonCard,
} from "../../components/Motion";
import { ErrorState, StatusBadge } from "../../components/UI";
import { apiRequest } from "../../lib/api";
import { colors, radius, spacing } from "../../theme/tokens";

interface HomePayload {
  tenant: { name: string; joinCode: string; tagline: string };
  student: { fullName: string; batchName: string | null };
  metrics: {
    progressPercent: number;
    pendingTasks: number;
    dueTests: number;
    unreadNotifications: number;
  };
  featuredLiveClass: {
    id: string;
    title: string;
    topic: string;
    instructorName: string;
    scheduledLabel: string;
    startsInLabel: string;
    roomLabel: string;
  } | null;
  continueCourses: Array<{
    id: string;
    title: string;
    instructorName: string;
    progressPercent: number;
    completedLessons: number;
    totalLessons: number;
    accentColor: string;
  }>;
  todaySchedule: Array<{
    id: string;
    timeLabel: string;
    subjectName: string;
    instructorName: string;
    roomLabel: string;
  }>;
  announcements: Array<{
    id: string;
    title: string;
    body: string;
    timeLabel: string;
  }>;
}

const QUICK_ACTIONS = [
  { label: "Materials", emoji: "📄", route: "/materials" as const },
  { label: "Assignments", emoji: "✍️", route: "/assignments" as const },
  { label: "Doubts", emoji: "💬", route: "/doubts" as const },
  { label: "Attendance", emoji: "📅", route: "/attendance" as const },
  { label: "Timetable", emoji: "🕒", route: "/timetable" as const },
  { label: "Fees", emoji: "💳", route: "/fees" as const },
  { label: "Results", emoji: "🏆", route: "/performance" as const },
  { label: "Support", emoji: "🛟", route: "/support" as const },
];

/**
 * 14–23. Student Home Dashboard — exact Stitch visual design wired to Neon PostgreSQL.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["student-home"],
    queryFn: () => apiRequest<HomePayload>("/api/v1/student/home"),
  });

  const firstName = data?.student.fullName.split(" ")[0] ?? "Student";

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      {/* Sticky Top App Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.instituteName} numberOfLines={1}>
              {data?.tenant.name ?? "Loading institute..."}
            </Text>
            <Text style={styles.greeting} numberOfLines={1}>
              Good morning, {firstName}
            </Text>
          </View>
        </View>
        <AnimatedPressable
          accessibilityLabel="Open notifications"
          onPress={() => router.push("/notifications")}
          style={styles.notifBtn}
        >
          <Text style={{ fontSize: 18 }}>🔔</Text>
          {(data?.metrics.unreadNotifications ?? 0) > 0 ? <View style={styles.notifDot} /> : null}
        </AnimatedPressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {isLoading ? (
          <View style={{ gap: spacing.lg }}>
            <SkeletonCard height={160} />
            <SkeletonCard height={86} />
            <SkeletonCard height={110} />
          </View>
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Could not reach API server."}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : (
          <>
            {/* Featured Live Class Card */}
            {data.featuredLiveClass ? (
              <FadeSlideIn delay={0}>
                <View style={styles.liveCard}>
                  <View style={styles.rowBetween}>
                    <StatusBadge
                      label={data.featuredLiveClass.startsInLabel}
                      tone="error"
                      dot={<PulseDot color={colors.error} size={7} />}
                    />
                    <Text style={styles.metaText}>
                      {data.featuredLiveClass.scheduledLabel} · {data.featuredLiveClass.roomLabel}
                    </Text>
                  </View>

                  <View style={{ gap: 4 }}>
                    <Text style={styles.liveTitle}>{data.featuredLiveClass.title}</Text>
                    <Text style={styles.liveSub}>
                      {data.featuredLiveClass.instructorName} · {data.featuredLiveClass.topic}
                    </Text>
                  </View>

                  <View style={styles.liveActions}>
                    <AnimatedPressable
                      onPress={() => router.push("/(tabs)/live")}
                      style={styles.primaryBtn}
                    >
                      <Text style={styles.primaryBtnText}>▶ Join live class</Text>
                    </AnimatedPressable>
                    <AnimatedPressable
                      onPress={() => router.push("/(tabs)/learning")}
                      style={styles.secondaryBtn}
                    >
                      <Text style={styles.secondaryBtnText}>Syllabus</Text>
                    </AnimatedPressable>
                  </View>
                </View>
              </FadeSlideIn>
            ) : null}

            {/* 3 Glanceable Summary Metrics */}
            <FadeSlideIn delay={60}>
              <View style={styles.metricsRow}>
                <View style={styles.metricCard}>
                  <Text style={styles.metricLabel}>Progress</Text>
                  <Text style={styles.metricValue}>{data.metrics.progressPercent}%</Text>
                </View>
                <AnimatedPressable
                  onPress={() => router.push("/assignments")}
                  style={styles.metricCard}
                >
                  <Text style={styles.metricLabel}>Pending</Text>
                  <Text style={styles.metricValue}>{data.metrics.pendingTasks} tasks</Text>
                </AnimatedPressable>
                <AnimatedPressable
                  onPress={() => router.push("/(tabs)/tests")}
                  style={styles.metricCard}
                >
                  <Text style={styles.metricLabel}>Tests</Text>
                  <Text style={styles.metricValue}>{data.metrics.dueTests} due</Text>
                </AnimatedPressable>
              </View>
            </FadeSlideIn>

            {/* Quick Actions Grid */}
            <FadeSlideIn delay={110}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Quick actions</Text>
              </View>
              <View style={styles.quickGrid}>
                {QUICK_ACTIONS.map((item) => (
                  <AnimatedPressable
                    key={item.label}
                    onPress={() => router.push(item.route)}
                    style={styles.quickItem}
                  >
                    <View style={styles.quickIconBox}>
                      <Text style={{ fontSize: 20 }}>{item.emoji}</Text>
                    </View>
                    <Text style={styles.quickLabel} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </AnimatedPressable>
                ))}
              </View>
            </FadeSlideIn>

            {/* Continue Learning */}
            <FadeSlideIn delay={160}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Continue learning</Text>
                <AnimatedPressable onPress={() => router.push("/(tabs)/learning")}>
                  <Text style={styles.seeAll}>See all</Text>
                </AnimatedPressable>
              </View>
              <View style={{ gap: spacing.md }}>
                {data.continueCourses.map((course) => (
                  <AnimatedPressable
                    key={course.id}
                    onPress={() => router.push(`/courses/${course.id}`)}
                    style={styles.courseCard}
                  >
                    <View style={{ flex: 1, gap: 6 }}>
                      <Text style={styles.courseTitle}>{course.title}</Text>
                      <Text style={styles.metaText}>
                        {course.instructorName} · {course.completedLessons}/{course.totalLessons}{" "}
                        lessons
                      </Text>
                      <AnimatedProgressBar
                        percent={course.progressPercent}
                        color={course.accentColor}
                        height={7}
                      />
                    </View>
                    <Text style={styles.coursePct}>{course.progressPercent}%</Text>
                  </AnimatedPressable>
                ))}
              </View>
            </FadeSlideIn>

            {/* Today's Schedule */}
            <FadeSlideIn delay={210}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Today&apos;s schedule</Text>
                <AnimatedPressable onPress={() => router.push("/timetable")}>
                  <Text style={styles.seeAll}>Timetable</Text>
                </AnimatedPressable>
              </View>
              <View style={styles.listCard}>
                {data.todaySchedule.map((slot, idx) => (
                  <View
                    key={slot.id}
                    style={[styles.scheduleRow, idx > 0 && styles.rowDivider]}
                  >
                    <View style={styles.timePill}>
                      <Text style={styles.timeText}>{slot.timeLabel}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle}>{slot.subjectName}</Text>
                      <Text style={styles.metaText}>
                        {slot.instructorName} · {slot.roomLabel}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </FadeSlideIn>

            {/* Recent Announcements */}
            <FadeSlideIn delay={260}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent announcements</Text>
                <AnimatedPressable onPress={() => router.push("/notifications")}>
                  <Text style={styles.seeAll}>All</Text>
                </AnimatedPressable>
              </View>
              <View style={styles.listCard}>
                {data.announcements.map((item, idx) => (
                  <AnimatedPressable
                    key={item.id}
                    onPress={() => router.push("/notifications")}
                    style={[styles.announceRow, idx > 0 && styles.rowDivider]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={styles.rowTitle}>{item.title}</Text>
                      <Text style={styles.metaText}>{item.timeLabel}</Text>
                    </View>
                    <Text style={styles.announceBody} numberOfLines={2}>
                      {item.body}
                    </Text>
                  </AnimatedPressable>
                ))}
              </View>
            </FadeSlideIn>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: spacing.md, flex: 1 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 16, fontWeight: "700", color: colors.primary },
  instituteName: { fontSize: 12, color: colors.muted, fontWeight: "500" },
  greeting: { fontSize: 16, color: colors.text, fontWeight: "700" },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  notifDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  scroll: { padding: spacing.xl, gap: spacing.xxl, paddingBottom: 40 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  liveCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  liveTitle: { fontSize: 20, fontWeight: "700", color: colors.text },
  liveSub: { fontSize: 14, color: colors.muted },
  liveActions: { flexDirection: "row", gap: spacing.md },
  primaryBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: colors.onPrimary, fontSize: 14, fontWeight: "600" },
  secondaryBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  metricsRow: { flexDirection: "row", gap: spacing.md },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: 4,
  },
  metricLabel: { fontSize: 12, color: colors.muted, fontWeight: "500" },
  metricValue: { fontSize: 19, color: colors.text, fontWeight: "700" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  seeAll: { fontSize: 13, fontWeight: "600", color: colors.primary },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  quickItem: {
    width: "22%",
    flexGrow: 1,
    alignItems: "center",
    gap: 6,
  },
  quickIconBox: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { fontSize: 12, fontWeight: "500", color: colors.text },
  courseCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  courseTitle: { fontSize: 15, fontWeight: "600", color: colors.text },
  coursePct: { fontSize: 15, fontWeight: "700", color: colors.primary },
  metaText: { fontSize: 12, color: colors.muted },
  listCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  scheduleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },
  announceRow: {
    padding: spacing.lg,
    gap: 4,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  timePill: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  timeText: { fontSize: 12, fontWeight: "700", color: colors.primary },
  rowTitle: { fontSize: 14, fontWeight: "600", color: colors.text },
  announceBody: { fontSize: 13, color: colors.muted, lineHeight: 19 },
});
