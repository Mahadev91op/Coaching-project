import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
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

interface CourseDetailPayload {
  course: {
    id: string;
    title: string;
    instructorName: string;
    category: string;
    description: string;
    progressPercent: number;
    accentColor: string;
  };
  lessons: Array<{
    id: string;
    chapterTitle: string;
    title: string;
    durationMinutes: number;
    isCompleted: boolean;
    isLocked: boolean;
  }>;
}

/**
 * 26–28, 34–36. Course Details, Chapters, Progress & Locked Lessons.
 */
export default function CourseDetailScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const router = useRouter();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-course", courseId],
    queryFn: () => apiRequest<CourseDetailPayload>(`/api/v1/student/courses/${courseId}`),
    enabled: Boolean(courseId),
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader
        title={data?.course.title ?? "Course Details"}
        subtitle={data?.course.instructorName}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={160} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load course."}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <FadeSlideIn>
              <View style={styles.hero}>
                <StatusBadge label={data.course.category} tone="primary" />
                <Text style={styles.title}>{data.course.title}</Text>
                <Text style={styles.desc}>{data.course.description}</Text>
                <View style={styles.progressMeta}>
                  <Text style={styles.metaText}>Overall progress</Text>
                  <Text style={styles.pct}>{data.course.progressPercent}%</Text>
                </View>
                <AnimatedProgressBar
                  percent={data.course.progressPercent}
                  color={data.course.accentColor}
                  height={9}
                />
              </View>
            </FadeSlideIn>

            <Text style={styles.sectionTitle}>Lessons & Chapters</Text>
            <View style={{ gap: spacing.md }}>
              {data.lessons.map((lesson, idx) => (
                <FadeSlideIn key={lesson.id} delay={idx * 45}>
                  <AnimatedPressable
                    disabled={lesson.isLocked}
                    onPress={() => router.push(`/lessons/${lesson.id}`)}
                    style={[styles.lessonCard, lesson.isLocked && styles.lockedCard]}
                  >
                    <View
                      style={[
                        styles.lessonIcon,
                        lesson.isCompleted
                          ? { backgroundColor: colors.successSoft }
                          : lesson.isLocked
                            ? { backgroundColor: colors.surfaceSubtle }
                            : { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <Ionicons
                        name={
                          lesson.isCompleted
                            ? "checkmark-circle"
                            : lesson.isLocked
                              ? "lock-closed"
                              : "play"
                        }
                        size={20}
                        color={
                          lesson.isCompleted
                            ? colors.success
                            : lesson.isLocked
                              ? colors.muted
                              : colors.primary
                        }
                      />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.metaText}>{lesson.chapterTitle}</Text>
                      <Text style={styles.lessonTitle}>{lesson.title}</Text>
                      <Text style={styles.metaText}>{lesson.durationMinutes} min</Text>
                    </View>
                    <StatusBadge
                      label={
                        lesson.isCompleted ? "Done" : lesson.isLocked ? "Locked" : "Watch"
                      }
                      tone={
                        lesson.isCompleted ? "success" : lesson.isLocked ? "neutral" : "primary"
                      }
                    />
                  </AnimatedPressable>
                </FadeSlideIn>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 40 },
  hero: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  title: { fontSize: 20, fontWeight: "700", color: colors.text },
  desc: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  progressMeta: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.xs },
  pct: { fontSize: 14, fontWeight: "700", color: colors.primary },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  lessonCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  lockedCard: { opacity: 0.65 },
  lessonIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  lessonTitle: { fontSize: 15, fontWeight: "600", color: colors.text },
  metaText: { fontSize: 12, color: colors.muted },
});
