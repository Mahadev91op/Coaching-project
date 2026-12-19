import React from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AnimatedPressable,
  AnimatedProgressBar,
  FadeSlideIn,
  SkeletonCard,
} from "../../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import { apiRequest } from "../../lib/api";
import { colors, radius, spacing } from "../../theme/tokens";

interface CourseItem {
  id: string;
  title: string;
  instructorName: string;
  category: string;
  description: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  accentColor: string;
}

/**
 * 24–25. My Learning Overview & Courses.
 */
export default function LearningScreen() {
  const router = useRouter();
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["student-courses"],
    queryFn: () => apiRequest<CourseItem[]>("/api/v1/student/courses"),
  });

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScreenHeader title="My Learning" subtitle="Enrolled courses & modules" showBack={false} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        <View style={styles.shortcuts}>
          <AnimatedPressable onPress={() => router.push("/materials")} style={styles.chip}>
            <Text style={styles.chipText}>📄 Study Materials</Text>
          </AnimatedPressable>
          <AnimatedPressable onPress={() => router.push("/assignments")} style={styles.chip}>
            <Text style={styles.chipText}>✍️ Assignments</Text>
          </AnimatedPressable>
          <AnimatedPressable onPress={() => router.push("/doubts")} style={styles.chip}>
            <Text style={styles.chipText}>💬 Doubts</Text>
          </AnimatedPressable>
        </View>

        {isLoading ? (
          <View style={{ gap: spacing.md }}>
            <SkeletonCard height={140} />
            <SkeletonCard height={140} />
          </View>
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load courses."}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={{ gap: spacing.lg }}>
            {data.map((course, idx) => (
              <FadeSlideIn key={course.id} delay={idx * 60}>
                <AnimatedPressable
                  onPress={() => router.push(`/courses/${course.id}`)}
                  style={styles.card}
                >
                  <View style={styles.topRow}>
                    <StatusBadge label={course.category} tone="primary" />
                    <Text style={[styles.pct, { color: course.accentColor }]}>
                      {course.progressPercent}% complete
                    </Text>
                  </View>
                  <Text style={styles.title}>{course.title}</Text>
                  <Text style={styles.instructor}>{course.instructorName}</Text>
                  <Text style={styles.desc}>{course.description}</Text>
                  <AnimatedProgressBar
                    percent={course.progressPercent}
                    color={course.accentColor}
                    height={8}
                  />
                  <Text style={styles.footerText}>
                    {course.completedLessons} of {course.totalLessons} lessons completed · Tap to
                    open
                  </Text>
                </AnimatedPressable>
              </FadeSlideIn>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 40 },
  shortcuts: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pct: { fontSize: 12, fontWeight: "700" },
  title: { fontSize: 18, fontWeight: "700", color: colors.text },
  instructor: { fontSize: 13, fontWeight: "600", color: colors.muted },
  desc: { fontSize: 13, color: colors.muted, lineHeight: 19, marginBottom: spacing.xs },
  footerText: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
