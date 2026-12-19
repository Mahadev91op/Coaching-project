import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedProgressBar, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

interface PerformancePayload {
  avgAccuracy: number;
  completedTestsCount: number;
  subjects: Array<{ id: string; name: string; progressPercent: number; accentColor: string }>;
  certificates: Array<{
    id: string;
    title: string;
    issuedDateLabel: string;
    credentialCode: string;
    category: string;
  }>;
}

/**
 * 92–98. Academic Performance, Subject Breakdown, Certificates & Achievements.
 */
export default function PerformanceScreen() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-performance"],
    queryFn: () => apiRequest<PerformancePayload>("/api/v1/student/performance"),
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Performance" subtitle="Results & certificates" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={160} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load performance."}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <FadeSlideIn>
              <View style={styles.hero}>
                <Text style={styles.heroLabel}>Average Test Accuracy</Text>
                <Text style={styles.heroValue}>{data.avgAccuracy}%</Text>
                <Text style={styles.heroSub}>
                  Across {data.completedTestsCount} completed tests
                </Text>
              </View>
            </FadeSlideIn>

            <Text style={styles.sectionTitle}>Subject-wise progress</Text>
            <View style={styles.card}>
              {data.subjects.map((sub, idx) => (
                <View key={sub.id} style={[styles.subRow, idx > 0 && styles.divider]}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.subTitle}>{sub.name}</Text>
                    <Text style={[styles.subPct, { color: sub.accentColor }]}>
                      {sub.progressPercent}%
                    </Text>
                  </View>
                  <AnimatedProgressBar
                    percent={sub.progressPercent}
                    color={sub.accentColor}
                    height={8}
                  />
                </View>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Certificates & Achievements</Text>
            <View style={{ gap: spacing.md }}>
              {data.certificates.map((cert, idx) => (
                <FadeSlideIn key={cert.id} delay={idx * 60}>
                  <View style={styles.certCard}>
                    <Ionicons
                      name={cert.category === "certificate" ? "ribbon-outline" : "trophy-outline"}
                      size={28}
                      color={cert.category === "certificate" ? colors.primary : colors.warning}
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.subTitle}>{cert.title}</Text>
                      <Text style={styles.meta}>
                        Issued {cert.issuedDateLabel} · {cert.credentialCode}
                      </Text>
                    </View>
                    <StatusBadge label={cert.category.toUpperCase()} tone="success" />
                  </View>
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
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    alignItems: "center",
    gap: 4,
  },
  heroLabel: { color: "#DBEAFE", fontSize: 13, fontWeight: "600" },
  heroValue: { color: "#FFFFFF", fontSize: 38, fontWeight: "700" },
  heroSub: { color: "#DBEAFE", fontSize: 13 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  subRow: { padding: spacing.lg, gap: spacing.sm },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  subTitle: { fontSize: 15, fontWeight: "600", color: colors.text },
  subPct: { fontSize: 14, fontWeight: "700" },
  certCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  meta: { fontSize: 12, color: colors.muted },
});
