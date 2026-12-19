import React from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AnimatedPressable,
  AnimatedProgressBar,
  FadeSlideIn,
  SkeletonCard,
} from "../components/Motion";
import { ErrorState, StatusBadge } from "../components/UI";
import { apiRequest, setActiveCourseId } from "../lib/api";
import { cardShadow, colors, radius, spacing } from "../theme/tokens";
import LOGO_HORIZONTAL from "../assets/brand/logo-horizontal.png";

interface EnrollmentItem {
  enrollmentId: string;
  courseId: string;
  title: string;
  instructorName: string;
  category: string;
  thumbnailUrl: string | null;
  accentColor: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
}

/**
 * Shown automatically when a logged-in student owns 2+ courses.
 * Pick a course card to open that course's full dashboard.
 */
export default function SelectCourseScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-enrollments"],
    queryFn: () => apiRequest<EnrollmentItem[]>("/api/v1/student/enrollments"),
  });

  const handleSelect = (courseId: string) => {
    setActiveCourseId(courseId);
    void qc.invalidateQueries({ queryKey: ["student-home"] });
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <AnimatedPressable onPress={() => router.push("/explore")}>
          <Image
            source={LOGO_HORIZONTAL}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="DevSamp"
          />
        </AnimatedPressable>
        <AnimatedPressable onPress={() => router.push("/explore")} style={styles.exploreBtn}>
          <Ionicons name="compass-outline" size={15} color={colors.primary} />
          <Text style={styles.exploreText}>Explore</Text>
        </AnimatedPressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={{ gap: 6 }}>
          <Text style={styles.heading}>Choose your course</Text>
          <Text style={styles.sub}>
            You&apos;re enrolled in {data?.length ?? "multiple"} courses. Select one to continue
            learning.
          </Text>
        </View>

        {isLoading ? (
          <View style={{ gap: spacing.md }}>
            <SkeletonCard height={140} />
            <SkeletonCard height={140} />
          </View>
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Could not load your courses."}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={{ gap: spacing.lg }}>
            {data.map((item, idx) => (
              <FadeSlideIn key={item.enrollmentId} delay={idx * 60}>
                <AnimatedPressable
                  onPress={() => handleSelect(item.courseId)}
                  style={styles.card}
                >
                  {item.thumbnailUrl ? (
                    <Image
                      source={{ uri: item.thumbnailUrl }}
                      style={styles.thumb}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.thumbFallback, { backgroundColor: item.accentColor }]} />
                  )}
                  <View style={styles.cardBody}>
                    <View style={styles.rowBetween}>
                      <StatusBadge label={item.category} tone="primary" />
                      <Text style={[styles.pct, { color: item.accentColor }]}>
                        {item.progressPercent}%
                      </Text>
                    </View>
                    <Text style={styles.title}>{item.title}</Text>
                    <Text style={styles.meta}>
                      {item.instructorName} · {item.completedLessons}/{item.totalLessons} lessons
                    </Text>
                    <AnimatedProgressBar
                      percent={item.progressPercent}
                      color={item.accentColor}
                      height={7}
                    />
                    <View style={styles.continueRow}>
                      <Text style={styles.continueText}>Continue course</Text>
                      <Ionicons name="arrow-forward" size={16} color={colors.primary} />
                    </View>
                  </View>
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
  logo: { width: 138, height: 31 },
  exploreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  exploreText: { fontSize: 12.5, fontWeight: "700", color: colors.primary },
  scroll: { padding: spacing.xl, gap: spacing.xl, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  sub: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: "hidden",
    ...cardShadow,
  },
  thumb: { width: "100%", height: 140 },
  thumbFallback: { width: "100%", height: 140 },
  cardBody: { padding: spacing.xl, gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pct: { fontSize: 14, fontWeight: "700" },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  meta: { fontSize: 12.5, color: colors.muted },
  continueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
    marginTop: 4,
  },
  continueText: { fontSize: 13.5, fontWeight: "700", color: colors.primary },
});
