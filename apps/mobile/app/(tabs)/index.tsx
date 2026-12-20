import React from "react";
import { Image, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AnimatedPressable,
  AnimatedProgressBar,
  FadeSlideIn,
  SkeletonCard,
} from "../../components/Motion";
import { ErrorState } from "../../components/UI";
import { apiRequest, getActiveCourseId, getActiveUserId } from "../../lib/api";
import { useTabBarScroll } from "../../lib/tabBarScroll";
import { cardShadow, colors, radius, spacing } from "../../theme/tokens";
import LOGO_SYMBOL from "../../assets/brand/logo-symbol.png";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

interface HomePayload {
  tenant: { name: string; joinCode: string; tagline: string };
  student: { fullName: string; batchName: string | null };
  enrolledCount: number;
  activeCourse: {
    id: string;
    title: string;
    instructorName: string;
    category: string;
    description: string;
    thumbnailUrl: string | null;
    progressPercent: number;
    completedLessons: number;
    totalLessons: number;
    accentColor: string;
  } | null;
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
  courseOverviewStats?: {
    lessonsCompleted: number;
    totalLessons: number;
    attendancePercent: number;
    testsCompleted: number;
    avgTestScore: number;
  };
  latestLessons?: Array<{
    id: string;
    chapterTitle: string;
    title: string;
    durationMinutes: number;
    isCompleted: boolean;
    createdAt: string;
  }>;
  announcements: Array<{
    id: string;
    title: string;
    body: string;
    timeLabel: string;
  }>;
}

type QuickActionItem = {
  label: string;
  icon: IconName;
  tintBg: string;
  tintFg: string;
  route:
    | "/materials"
    | "/assignments"
    | "/doubts"
    | "/attendance"
    | "/timetable"
    | "/fees"
    | "/performance"
    | "/support";
};

const QUICK_ROW_1: QuickActionItem[] = [
  {
    label: "Materials",
    icon: "document-text-outline",
    tintBg: "#EBF2FF",
    tintFg: "#155EEF",
    route: "/materials",
  },
  {
    label: "Tasks",
    icon: "checkmark-done-outline",
    tintBg: "#ECFDF3",
    tintFg: "#079455",
    route: "/assignments",
  },
  {
    label: "Doubts",
    icon: "chatbubble-ellipses-outline",
    tintBg: "#F4F3FF",
    tintFg: "#6938EF",
    route: "/doubts",
  },
  {
    label: "Attendance",
    icon: "calendar-outline",
    tintBg: "#FFFAEB",
    tintFg: "#DC6803",
    route: "/attendance",
  },
];

const QUICK_ROW_2: QuickActionItem[] = [
  {
    label: "Timetable",
    icon: "time-outline",
    tintBg: "#EFF8FF",
    tintFg: "#1570EF",
    route: "/timetable",
  },
  { label: "Fees", icon: "card-outline", tintBg: "#FEF3F2", tintFg: "#D92D20", route: "/fees" },
  {
    label: "Results",
    icon: "trophy-outline",
    tintBg: "#FFFAEB",
    tintFg: "#B54708",
    route: "/performance",
  },
  {
    label: "Support",
    icon: "help-buoy-outline",
    tintBg: "#F1F5F9",
    tintFg: "#334155",
    route: "/support",
  },
];

function getTimeGreeting(): { text: string; icon: IconName } {
  const hour = new Date().getHours();
  if (hour < 12) return { text: "Good morning", icon: "sunny-outline" };
  if (hour < 17) return { text: "Good afternoon", icon: "partly-sunny-outline" };
  return { text: "Good evening", icon: "moon-outline" };
}

function getTodayLabel(): string {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/**
 * 14–23. Student Home Dashboard — high-contrast surfaces, dynamic greeting header,
 * premium Navy->Blue gradient hero, centered 4x2 quick actions, and scroll-reactive nav.
 */
export default function HomeScreen() {
  const router = useRouter();
  const scrollCtx = useTabBarScroll();
  const currentUserId = getActiveUserId();
  const currentCourseId = getActiveCourseId();
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["student-home", currentUserId, currentCourseId],
    queryFn: () => apiRequest<HomePayload>("/api/v1/student/home"),
  });

  // Never show an empty dashboard if the user hasn't bought any course yet.
  React.useEffect(() => {
    if (data && data.enrolledCount === 0) {
      router.replace("/explore");
    }
  }, [data, router]);

  const fullName = data?.student.fullName ?? "Student";
  const firstName = fullName.split(" ")[0] ?? "Student";
  const greeting = getTimeGreeting();
  const todayLabel = getTodayLabel();
  const unreadCount = data?.metrics.unreadNotifications ?? 0;
  const activeCourse = data?.activeCourse ?? null;
  const latestUpdate = data?.announcements[0] ?? null;

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      {/* Clean Single-Row Header: DevSamp Logo + Greeting/Date/Name + Notification Bell */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <AnimatedPressable
            accessibilityLabel="Explore all courses"
            onPress={() => router.push("/explore")}
            style={styles.brandMarkBtn}
          >
            <Image
              source={LOGO_SYMBOL}
              style={styles.brandMarkImg}
              resizeMode="contain"
              accessibilityLabel="DevSamp"
            />
          </AnimatedPressable>

          <View style={styles.headerTextBlock}>
            <View style={styles.greetBadgeRow}>
              <Ionicons name={greeting.icon} size={13} color={colors.primary} />
              <Text style={styles.greetEyebrow} numberOfLines={1}>
                {greeting.text} · {todayLabel}
              </Text>
            </View>
            <Text style={styles.greeting} numberOfLines={1}>
              {firstName}
            </Text>
          </View>

          <AnimatedPressable
            accessibilityLabel="Open notifications"
            onPress={() => router.push("/notifications")}
            style={styles.iconBtn}
          >
            <Ionicons name="notifications-outline" size={20} color={colors.navy} />
            {unreadCount > 0 ? (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            ) : null}
          </AnimatedPressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollCtx?.onScroll}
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
            <SkeletonCard height={180} />
            <SkeletonCard height={94} />
            <SkeletonCard height={160} />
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
            {/* Active Enrolled Course Overview Card (replaces Starting Live card) */}
            {activeCourse ? (
              <FadeSlideIn delay={0}>
                <View style={styles.courseHeroWrap}>
                  {activeCourse.thumbnailUrl ? (
                    <Image
                      source={{ uri: activeCourse.thumbnailUrl }}
                      style={styles.courseHeroImg}
                      resizeMode="cover"
                    />
                  ) : null}
                  <LinearGradient
                    colors={["rgba(11,22,44,0.62)", "rgba(11,22,44,0.92)"]}
                    style={styles.courseHeroOverlay}
                  >
                    <View style={styles.rowBetween}>
                      <View style={styles.heroLivePill}>
                        <Ionicons name="checkmark-circle" size={13} color="#86EFAC" />
                        <Text style={styles.heroLiveText}>Enrolled · {activeCourse.category}</Text>
                      </View>
                      <Text style={styles.heroMeta}>
                        {activeCourse.completedLessons}/{activeCourse.totalLessons} lessons
                      </Text>
                    </View>

                    <View style={{ gap: 4 }}>
                      <Text style={styles.heroTitle}>{activeCourse.title}</Text>
                      <Text style={styles.heroSub}>{activeCourse.instructorName}</Text>
                    </View>

                    {latestUpdate ? (
                      <View style={styles.updateStrip}>
                        <Ionicons name="sparkles-outline" size={13} color="#93C5FD" />
                        <Text style={styles.updateText} numberOfLines={1}>
                          New: {latestUpdate.title}
                        </Text>
                      </View>
                    ) : null}

                    <View style={styles.heroActions}>
                      <AnimatedPressable
                        onPress={() => router.push(`/courses/${activeCourse.id}`)}
                        containerStyle={{ flex: 1 }}
                        style={styles.heroPrimaryBtn}
                      >
                        <Ionicons name="play" size={16} color={colors.navy} />
                        <Text style={styles.heroPrimaryText} numberOfLines={1}>
                          Continue
                        </Text>
                      </AnimatedPressable>
                      <AnimatedPressable
                        onPress={() =>
                          router.push(data.enrolledCount > 1 ? "/select-course" : "/explore")
                        }
                        containerStyle={{ flex: 1 }}
                        style={styles.heroSecondaryBtn}
                      >
                        <Text style={styles.heroSecondaryText} numberOfLines={1}>
                          {data.enrolledCount > 1 ? "Switch" : "More courses"}
                        </Text>
                        <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                      </AnimatedPressable>
                    </View>
                  </LinearGradient>
                </View>
              </FadeSlideIn>
            ) : null}

            {/* Redesigned 3 Equal-Width Stat Cards */}
            <FadeSlideIn delay={55}>
              <View style={styles.metricsRow}>
                <AnimatedPressable
                  onPress={() => router.push("/performance")}
                  containerStyle={{ flex: 1 }}
                  style={styles.metricCard}
                >
                  <View style={styles.metricTop}>
                    <View style={[styles.metricIcon, { backgroundColor: colors.primarySoft }]}>
                      <Ionicons name="trending-up" size={15} color={colors.primary} />
                    </View>
                    <Ionicons name="chevron-forward" size={13} color={colors.muted} />
                  </View>
                  <Text style={styles.metricValue}>{data.metrics.progressPercent}%</Text>
                  <Text style={styles.metricLabel}>Progress</Text>
                  <View style={styles.metricAccent}>
                    <View
                      style={[
                        styles.metricAccentFill,
                        {
                          width: `${Math.min(100, Math.max(8, data.metrics.progressPercent))}%`,
                          backgroundColor: colors.primary,
                        },
                      ]}
                    />
                  </View>
                </AnimatedPressable>

                <AnimatedPressable
                  onPress={() => router.push("/assignments")}
                  containerStyle={{ flex: 1 }}
                  style={styles.metricCard}
                >
                  <View style={styles.metricTop}>
                    <View style={[styles.metricIcon, { backgroundColor: colors.warningSoft }]}>
                      <Ionicons name="checkbox-outline" size={15} color={colors.warning} />
                    </View>
                    <Ionicons name="chevron-forward" size={13} color={colors.muted} />
                  </View>
                  <Text style={styles.metricValue}>{data.metrics.pendingTasks}</Text>
                  <Text style={styles.metricLabel}>Tasks</Text>
                  <View style={styles.metricAccent}>
                    <View
                      style={[
                        styles.metricAccentFill,
                        {
                          width: data.metrics.pendingTasks > 0 ? "55%" : "100%",
                          backgroundColor: colors.warning,
                        },
                      ]}
                    />
                  </View>
                </AnimatedPressable>

                <AnimatedPressable
                  onPress={() => router.push("/(tabs)/tests")}
                  containerStyle={{ flex: 1 }}
                  style={styles.metricCard}
                >
                  <View style={styles.metricTop}>
                    <View style={[styles.metricIcon, { backgroundColor: colors.successSoft }]}>
                      <Ionicons name="clipboard-outline" size={15} color={colors.success} />
                    </View>
                    <Ionicons name="chevron-forward" size={13} color={colors.muted} />
                  </View>
                  <Text style={styles.metricValue}>{data.metrics.dueTests}</Text>
                  <Text style={styles.metricLabel}>Tests</Text>
                  <View style={styles.metricAccent}>
                    <View
                      style={[
                        styles.metricAccentFill,
                        {
                          width: data.metrics.dueTests > 0 ? "48%" : "100%",
                          backgroundColor: colors.success,
                        },
                      ]}
                    />
                  </View>
                </AnimatedPressable>
              </View>
            </FadeSlideIn>

            {/* Perfectly Centered 4x2 Quick Actions Card */}
            <FadeSlideIn delay={105}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Quick actions</Text>
                <Text style={styles.sectionHint}>Tap to open</Text>
              </View>
              <View style={styles.quickCard}>
                {[QUICK_ROW_1, QUICK_ROW_2].map((row, rowIdx) => (
                  <View key={rowIdx} style={[styles.quickRow, rowIdx > 0 && styles.quickRowSpacer]}>
                    {row.map((item) => (
                      <AnimatedPressable
                        key={item.label}
                        onPress={() => router.push(item.route)}
                        containerStyle={{ flex: 1 }}
                        style={styles.quickCell}
                      >
                        <View style={[styles.quickIconBox, { backgroundColor: item.tintBg }]}>
                          <Ionicons name={item.icon} size={22} color={item.tintFg} />
                        </View>
                        <Text style={styles.quickLabel} numberOfLines={1}>
                          {item.label}
                        </Text>
                      </AnimatedPressable>
                    ))}
                  </View>
                ))}
              </View>
            </FadeSlideIn>

            {/* Course Progress Graph & New Video Lectures (Single-Course Scoped) */}
            <FadeSlideIn delay={155}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Progress overview</Text>
                <AnimatedPressable
                  onPress={() => router.push("/performance")}
                  style={styles.seeAllBtn}
                >
                  <Text style={styles.seeAll}>Full analytics</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                </AnimatedPressable>
              </View>
              <View style={[styles.quickCard, { gap: 12 }]}>
                {[
                  {
                    label: "Syllabus Completion",
                    pct: data.metrics.progressPercent,
                    color: colors.primary,
                  },
                  {
                    label: "Class Attendance",
                    pct: data.courseOverviewStats?.attendancePercent ?? 92,
                    color: colors.success,
                  },
                  {
                    label: "Test Score Avg",
                    pct: data.courseOverviewStats?.avgTestScore ?? 0,
                    color: colors.warning,
                  },
                ].map((bar) => (
                  <View key={bar.label} style={{ gap: 5 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={styles.metaText}>{bar.label}</Text>
                      <Text style={[styles.coursePct, { color: bar.color }]}>{bar.pct}%</Text>
                    </View>
                    <AnimatedProgressBar percent={bar.pct} color={bar.color} height={7} />
                  </View>
                ))}
              </View>
            </FadeSlideIn>

            {(data.latestLessons ?? []).length > 0 ? (
              <FadeSlideIn delay={180}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>New video lectures</Text>
                  <AnimatedPressable
                    onPress={() => router.push("/(tabs)/learning")}
                    style={styles.seeAllBtn}
                  >
                    <Text style={styles.seeAll}>Syllabus</Text>
                    <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                  </AnimatedPressable>
                </View>
                <View style={{ gap: spacing.sm }}>
                  {(data.latestLessons ?? []).slice(0, 3).map((lesson) => (
                    <AnimatedPressable
                      key={lesson.id}
                      onPress={() => router.push(`/lessons/${lesson.id}`)}
                      style={styles.courseCard}
                    >
                      <View style={[styles.courseStripe, { backgroundColor: colors.primary }]} />
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={styles.courseTitle} numberOfLines={1}>
                          {lesson.title}
                        </Text>
                        <Text style={styles.metaText} numberOfLines={1}>
                          {lesson.chapterTitle} · {lesson.durationMinutes} min ·{" "}
                          {new Date(lesson.createdAt).toLocaleDateString("en-IN")}
                        </Text>
                      </View>
                      <View style={styles.arrowCircle}>
                        <Ionicons name="play" size={13} color={colors.primary} />
                      </View>
                    </AnimatedPressable>
                  ))}
                </View>
              </FadeSlideIn>
            ) : null}

            {/* Today's Schedule */}
            <FadeSlideIn delay={205}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Today&apos;s schedule</Text>
                <AnimatedPressable
                  onPress={() => router.push("/timetable")}
                  style={styles.seeAllBtn}
                >
                  <Text style={styles.seeAll}>Full week</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                </AnimatedPressable>
              </View>
              <View style={styles.listCard}>
                {data.todaySchedule.map((slot, idx) => (
                  <AnimatedPressable
                    key={slot.id}
                    onPress={() => router.push("/timetable")}
                    style={[styles.scheduleRow, idx > 0 && styles.rowDivider]}
                  >
                    <View style={styles.timePill}>
                      <Text style={styles.timeText}>{slot.timeLabel}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {slot.subjectName}
                      </Text>
                      <Text style={styles.metaText} numberOfLines={1}>
                        {slot.instructorName} · {slot.roomLabel}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                  </AnimatedPressable>
                ))}
              </View>
            </FadeSlideIn>

            {/* Announcements */}
            <FadeSlideIn delay={255}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Announcements</Text>
                <AnimatedPressable
                  onPress={() => router.push("/notifications")}
                  style={styles.seeAllBtn}
                >
                  <Text style={styles.seeAll}>View all</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.primary} />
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
                      <Text style={[styles.rowTitle, { flex: 1 }]} numberOfLines={1}>
                        {item.title}
                      </Text>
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
    ...cardShadow,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  brandMarkBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  brandMarkImg: { width: 26, height: 24 },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  headerActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  greetBadgeRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  greetEyebrow: { fontSize: 11.5, color: colors.primary, fontWeight: "600" },
  avatarRing: {
    width: 46,
    height: 46,
    borderRadius: 15,
    padding: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInner: {
    width: "100%",
    height: "100%",
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 15, fontWeight: "700", color: "#FFFFFF", letterSpacing: 0.8 },
  onlineDot: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 13,
    height: 13,
    borderRadius: radius.full,
    backgroundColor: "#16A34A",
    borderWidth: 2,
    borderColor: colors.surface,
  },
  greeting: { fontSize: 18, color: colors.text, fontWeight: "700", letterSpacing: -0.3 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: colors.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  unreadBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  headerSubRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  institutePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexShrink: 1,
  },
  institutePillText: { fontSize: 11.5, fontWeight: "600", color: colors.primary, flexShrink: 1 },
  batchPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexShrink: 1,
  },
  batchPillText: { fontSize: 11.5, fontWeight: "500", color: colors.textSecondary, flexShrink: 1 },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: 112,
    gap: spacing.xl,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  headerTextBlock: { flex: 1, gap: 2 },
  courseHeroWrap: {
    borderRadius: radius.xxl,
    overflow: "hidden",
    position: "relative",
    backgroundColor: colors.navy,
    shadowColor: "#0B162C",
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  courseHeroImg: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  courseHeroOverlay: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  updateStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  updateText: { flex: 1, fontSize: 12.5, color: "#E2E8F0", fontWeight: "500" },
  heroLivePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  heroLiveText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700", letterSpacing: 0.2 },
  heroMeta: { fontSize: 12, color: "rgba(255,255,255,0.8)", fontWeight: "500" },
  heroTitle: { fontSize: 20, fontWeight: "700", color: "#FFFFFF", letterSpacing: -0.3 },
  heroSub: { fontSize: 13.5, color: "rgba(255,255,255,0.82)", lineHeight: 19 },
  heroActions: { flexDirection: "row", gap: spacing.md },
  heroPrimaryBtn: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    backgroundColor: "#FFFFFF",
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  heroPrimaryText: { color: colors.navy, fontSize: 14, fontWeight: "700" },
  heroSecondaryBtn: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  heroSecondaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  metricsRow: { flexDirection: "row", gap: 10 },
  metricCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 13,
    gap: 6,
    ...cardShadow,
  },
  metricTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metricIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  metricValue: { fontSize: 22, color: colors.text, fontWeight: "700", letterSpacing: -0.4 },
  metricLabel: { fontSize: 11.5, color: colors.muted, fontWeight: "600" },
  metricAccent: {
    height: 4,
    width: "100%",
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.full,
    overflow: "hidden",
    marginTop: 2,
  },
  metricAccentFill: {
    height: "100%",
    borderRadius: radius.full,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text, letterSpacing: -0.2 },
  sectionHint: { fontSize: 12, fontWeight: "500", color: colors.muted },
  seeAllBtn: { flexDirection: "row", alignItems: "center", gap: 2 },
  seeAll: { fontSize: 13, fontWeight: "600", color: colors.primary },
  quickCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    ...cardShadow,
  },
  quickRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quickRowSpacer: { marginTop: spacing.lg },
  quickCell: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  quickIconBox: {
    width: 50,
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
    textAlign: "center",
  },
  courseCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...cardShadow,
  },
  courseStripe: {
    width: 4,
    alignSelf: "stretch",
    borderRadius: radius.full,
  },
  courseTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  courseRight: { alignItems: "center", gap: 6, paddingLeft: 4 },
  coursePct: { fontSize: 13, fontWeight: "700", color: colors.primary },
  arrowCircle: {
    width: 26,
    height: 26,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  metaText: { fontSize: 12, color: colors.muted },
  listCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: "hidden",
    ...cardShadow,
  },
  scheduleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  announceRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    gap: 4,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  timePill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.sm,
    minWidth: 74,
    alignItems: "center",
  },
  timeText: { fontSize: 12, fontWeight: "700", color: colors.primary },
  rowTitle: { fontSize: 14, fontWeight: "600", color: colors.text },
  announceBody: { fontSize: 13, color: colors.muted, lineHeight: 19 },
});
