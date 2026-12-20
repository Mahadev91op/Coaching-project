import React, { useState } from "react";
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, PulseDot, SkeletonCard } from "../../components/Motion";
import { EmptyState, ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import { apiRequest } from "../../lib/api";
import { useTabBarScroll } from "../../lib/tabBarScroll";
import { cardShadow, colors, radius, spacing } from "../../theme/tokens";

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
  const scrollCtx = useTabBarScroll();
  const [filter, setFilter] = useState<"all" | "live" | "upcoming" | "recorded">("all");
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["student-live"],
    queryFn: () => apiRequest<LiveClassItem[]>("/api/v1/student/live-classes"),
  });

  const filtered = (data ?? []).filter((item) =>
    filter === "all" ? true : item.status === filter,
  );

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScreenHeader title="Live Classes" subtitle="YouTube Live & recordings" showBack={false} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollCtx?.onScroll}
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
            <SkeletonCard height={140} />
            <SkeletonCard height={140} />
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
              <FadeSlideIn key={item.id} delay={idx * 55}>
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
                      dot={
                        item.status === "live" ? (
                          <PulseDot color={colors.error} size={7} />
                        ) : undefined
                      }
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
                      item.status === "recorded" && {
                        backgroundColor: colors.surfaceSubtle,
                        borderWidth: 1,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={item.status === "recorded" ? "play-outline" : "videocam-outline"}
                      size={18}
                      color={item.status === "recorded" ? colors.text : colors.onPrimary}
                    />
                    <Text
                      style={[styles.btnText, item.status === "recorded" && { color: colors.text }]}
                    >
                      {item.status === "recorded" ? "Watch recording" : "Join live class"}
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
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 112 },
  tabs: { flexDirection: "row", gap: spacing.sm },
  tab: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  tabText: { fontSize: 12.5, fontWeight: "600", color: colors.muted },
  tabTextActive: { color: colors.onPrimary },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.sm,
    ...cardShadow,
  },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  sub: { fontSize: 13.5, color: colors.textSecondary, lineHeight: 19 },
  meta: { fontSize: 12, color: colors.muted },
  btn: {
    marginTop: spacing.xs,
    minHeight: 48,
    flexDirection: "row",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  btnText: { color: colors.onPrimary, fontWeight: "600", fontSize: 14 },
});
