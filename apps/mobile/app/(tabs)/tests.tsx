import React from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import { apiRequest } from "../../lib/api";
import { useTabBarScroll } from "../../lib/tabBarScroll";
import { cardShadow, colors, radius, spacing } from "../../theme/tokens";

interface TestItem {
  id: string;
  title: string;
  subjectName: string;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  scheduledLabel: string;
  status: string;
  bestScore: number | null;
  accuracyPercent: number | null;
}

/**
 * 64–66. Test Dashboard.
 */
export default function TestsScreen() {
  const router = useRouter();
  const scrollCtx = useTabBarScroll();
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["student-tests"],
    queryFn: () => apiRequest<TestItem[]>("/api/v1/student/tests"),
  });

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScreenHeader title="Tests & Exams" subtitle="Quizzes, results & analysis" showBack={false} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollCtx?.onScroll}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        {isLoading ? (
          <View style={{ gap: spacing.md }}>
            <SkeletonCard height={120} />
            <SkeletonCard height={120} />
          </View>
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load tests."}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={{ gap: spacing.lg }}>
            {data.map((test, idx) => (
              <FadeSlideIn key={test.id} delay={idx * 60}>
                <AnimatedPressable
                  onPress={() => router.push(`/tests/${test.id}`)}
                  style={styles.card}
                >
                  <View style={styles.rowBetween}>
                    <StatusBadge
                      label={test.status.toUpperCase()}
                      tone={
                        test.status === "available"
                          ? "primary"
                          : test.status === "completed"
                            ? "success"
                            : "warning"
                      }
                    />
                    <Text style={styles.meta}>{test.scheduledLabel}</Text>
                  </View>
                  <Text style={styles.title}>{test.title}</Text>
                  <Text style={styles.sub}>
                    {test.subjectName} · {test.totalQuestions} questions · {test.durationMinutes}{" "}
                    mins · {test.totalMarks} marks
                  </Text>
                  {test.status === "completed" && test.bestScore !== null ? (
                    <Text style={styles.score}>
                      Score: {test.bestScore}/{test.totalMarks} ({test.accuracyPercent ?? 0}%
                      accuracy)
                    </Text>
                  ) : (
                    <Text style={styles.cta}>
                      {test.status === "available" ? "Start interactive test →" : "View details →"}
                    </Text>
                  )}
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
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 112 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
    ...cardShadow,
  },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  sub: { fontSize: 13, color: colors.muted },
  meta: { fontSize: 12, color: colors.muted },
  score: { fontSize: 13, fontWeight: "700", color: colors.success },
  cta: { fontSize: 13, fontWeight: "700", color: colors.primary },
});
