import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedProgressBar, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

interface AttendancePayload {
  summary: { percent: number; total: number; present: number; late: number; absent: number };
  records: Array<{
    id: string;
    dateLabel: string;
    subjectName: string;
    status: string;
    remarks: string | null;
  }>;
}

/**
 * 77–80. Attendance Overview & History.
 */
export default function AttendanceScreen() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-attendance"],
    queryFn: () => apiRequest<AttendancePayload>("/api/v1/student/attendance"),
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Attendance" subtitle="Overview & daily logs" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={150} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load attendance."}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <FadeSlideIn>
              <View style={styles.hero}>
                <Text style={styles.pct}>{data.summary.percent}%</Text>
                <Text style={styles.heroSub}>
                  Overall attendance across {data.summary.total} sessions
                </Text>
                <AnimatedProgressBar
                  percent={data.summary.percent}
                  color={colors.success}
                  height={8}
                />
                <View style={styles.statsRow}>
                  <Text style={[styles.stat, { color: colors.success }]}>
                    Present: {data.summary.present}
                  </Text>
                  <Text style={[styles.stat, { color: colors.warning }]}>
                    Late: {data.summary.late}
                  </Text>
                  <Text style={[styles.stat, { color: colors.error }]}>
                    Absent: {data.summary.absent}
                  </Text>
                </View>
              </View>
            </FadeSlideIn>

            <View style={styles.listCard}>
              {data.records.map((rec, idx) => (
                <View key={rec.id} style={[styles.row, idx > 0 && styles.divider]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.rowTitle}>{rec.subjectName}</Text>
                    <Text style={styles.meta}>
                      {rec.dateLabel} · {rec.remarks ?? "Logged"}
                    </Text>
                  </View>
                  <StatusBadge
                    label={rec.status.toUpperCase()}
                    tone={
                      rec.status === "present"
                        ? "success"
                        : rec.status === "late"
                          ? "warning"
                          : "error"
                    }
                  />
                </View>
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
  pct: { fontSize: 34, fontWeight: "700", color: colors.text },
  heroSub: { fontSize: 13, color: colors.muted },
  statsRow: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.xs },
  stat: { fontSize: 13, fontWeight: "700" },
  listCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.lg,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  rowTitle: { fontSize: 15, fontWeight: "600", color: colors.text },
  meta: { fontSize: 12, color: colors.muted },
});
