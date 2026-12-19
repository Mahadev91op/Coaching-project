import React, { useState } from "react";
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, PulseDot, SkeletonCard } from "../../components/Motion";
import { EmptyState, ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import { apiRequest } from "../../lib/api";
import { colors, radius, spacing } from "../../theme/tokens";

interface LiveClassItem {
  id: string;
  title: string;
  topic: string;
  instructorName: string;
  scheduledLabel: string;
  startsInLabel: string;
  roomLabel: string;
  status: string;
  streamUrl: string | null;
}

/**
 * 37–43. Live Classes Overview (Live, Upcoming, Recorded).
 */
export default function LiveScreen() {
  const [filter, setFilter] = useState<"all" | "live" | "upcoming" | "recorded">("all");
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["student-live"],
    queryFn: () => apiRequest<LiveClassItem[]>("/api/v1/student/live-classes"),
  });

  const filtered = (data ?? []).filter((item) => (filter === "all" ? true : item.status === filter));

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScreenHeader title="Live Classes" subtitle="YouTube Live & recordings" showBack={false} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        <View style={styles.tabs}>
          {(["all", "live", "upcoming", "recorded"] as const).map((tab) => (
            <AnimatedPressable
              key={tab}
              onPress={() => setFilter(tab)}
              style={[styles.tab, filter === tab && styles.tabActive]}
            >
              <Text style={[styles.tabText, filter === tab && styles.tabTextActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </AnimatedPressable>
          ))}
        </View>

        {isLoading ? (
          <View style={{ gap: spacing.md }}>
            <SkeletonCard height={130} />
            <SkeletonCard height={130} />
          </View>
        ) : isError ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load live classes."}
            onRetry={() => void refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState title="No classes here" body="Switch tabs or check back later." />
        ) : (
          <View style={{ gap: spacing.lg }}>
            {filtered.map((item, idx) => (
              <FadeSlideIn key={item.id} delay={idx * 60}>
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <StatusBadge
                      label={item.startsInLabel}
                      tone={
                        item.status === "live"
                          ? "error"
                          : item.status === "upcoming"
                            ? "primary"
                            : "neutral"
                      }
                      dot={item.status === "live" ? <PulseDot color={colors.error} size={7} /> : undefined}
                    />
                    <Text style={styles.meta}>{item.scheduledLabel}</Text>
                  </View>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.sub}>
                    {item.instructorName} · {item.topic}
                  </Text>
                  <Text style={styles.meta}>{item.roomLabel}</Text>
                  <AnimatedPressable
                    onPress={() => {
                      if (item.streamUrl) {
                        void Linking.openURL(item.streamUrl);
                      }
                    }}
                    style={[
                      styles.btn,
                      item.status === "recorded" && { backgroundColor: colors.surfaceSubtle },
                    ]}
                  >
                    <Text
                      style={[
                        styles.btnText,
                        item.status === "recorded" && { color: colors.text },
                      ]}
                    >
                      {item.status === "recorded" ? "Watch recording" : "Join YouTube Live"}
                    </Text>
                  </AnimatedPressable>
                </View>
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
  tabs: { flexDirection: "row", gap: spacing.sm },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: "600", color: colors.muted },
  tabTextActive: { color: colors.onPrimary },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  sub: { fontSize: 14, color: colors.muted },
  meta: { fontSize: 12, color: colors.muted },
  btn: {
    marginTop: spacing.xs,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: "center",
  },
  btnText: { color: colors.onPrimary, fontWeight: "600", fontSize: 14 },
});
