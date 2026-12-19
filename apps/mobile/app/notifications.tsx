import React, { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { EmptyState, ErrorState, ScreenHeader } from "../components/UI";
import { apiRequest } from "../lib/api";
import { cardShadow, colors, radius, spacing } from "../theme/tokens";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: string;
  timeLabel: string;
  isRead: boolean;
}

const CAT_META: Record<string, { icon: IconName; bg: string; fg: string; label: string }> = {
  live: { icon: "radio-outline", bg: colors.errorSoft, fg: colors.error, label: "Live class" },
  assignment: {
    icon: "checkmark-done-outline",
    bg: colors.warningSoft,
    fg: colors.warning,
    label: "Assignment",
  },
  test: { icon: "clipboard-outline", bg: colors.primarySoft, fg: colors.primary, label: "Test" },
  fee: { icon: "card-outline", bg: colors.successSoft, fg: colors.success, label: "Fees" },
  announcement: {
    icon: "megaphone-outline",
    bg: colors.primarySoft,
    fg: colors.primary,
    label: "Update",
  },
};

/**
 * 99–100. Advanced Notification Center:
 * - Filter tabs (All / Unread / Live / Tasks)
 * - Mark all read & Clear read (persisted in Neon PostgreSQL)
 * - Category icon tiles + unread left accent bar
 */
export default function NotificationsScreen() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | "unread" | "live" | "assignment">("all");

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["student-notifications"],
    queryFn: () => apiRequest<NotificationItem[]>("/api/v1/student/notifications"),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["student-notifications"] });
    void qc.invalidateQueries({ queryKey: ["student-home"] });
  };

  const readMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/api/v1/student/notifications/${id}/read`, { method: "POST" }),
    onSuccess: invalidate,
  });

  const readAllMutation = useMutation({
    mutationFn: () => apiRequest("/api/v1/student/notifications/read-all", { method: "POST" }),
    onSuccess: invalidate,
  });

  const clearReadMutation = useMutation({
    mutationFn: () => apiRequest("/api/v1/student/notifications/clear-read", { method: "POST" }),
    onSuccess: invalidate,
  });

  const items = data ?? [];
  const unreadCount = items.filter((n) => !n.isRead).length;
  const readCount = items.filter((n) => n.isRead).length;
  const filtered = items.filter((n) => {
    if (filter === "unread") return !n.isRead;
    if (filter === "live") return n.category === "live";
    if (filter === "assignment") return n.category === "assignment";
    return true;
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread updates` : "All caught up"}
        rightElement={
          unreadCount > 0 ? (
            <AnimatedPressable
              onPress={() => readAllMutation.mutate()}
              style={styles.headerActionBtn}
            >
              <Ionicons name="checkmark-done" size={16} color={colors.primary} />
              <Text style={styles.headerActionText}>Read all</Text>
            </AnimatedPressable>
          ) : null
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        {/* Filter Pills */}
        <View style={styles.tabs}>
          {[
            { key: "all" as const, label: `All (${items.length})` },
            { key: "unread" as const, label: `Unread (${unreadCount})` },
            { key: "live" as const, label: "Live" },
            { key: "assignment" as const, label: "Tasks" },
          ].map((t) => (
            <AnimatedPressable
              key={t.key}
              onPress={() => setFilter(t.key)}
              containerStyle={{ flex: 1 }}
              style={[styles.tab, filter === t.key && styles.tabActive]}
            >
              <Text
                numberOfLines={1}
                style={[styles.tabText, filter === t.key && styles.tabTextActive]}
              >
                {t.label}
              </Text>
            </AnimatedPressable>
          ))}
        </View>

        {/* Action Row */}
        {readCount > 0 ? (
          <View style={styles.toolbarRow}>
            <Text style={styles.toolbarHint}>Tap any unread card to mark as read</Text>
            <AnimatedPressable
              onPress={() => clearReadMutation.mutate()}
              style={styles.clearBtn}
            >
              <Ionicons name="trash-outline" size={14} color={colors.error} />
              <Text style={styles.clearBtnText}>Clear read</Text>
            </AnimatedPressable>
          </View>
        ) : null}

        {isLoading ? (
          <View style={{ gap: spacing.md }}>
            <SkeletonCard height={100} />
            <SkeletonCard height={100} />
          </View>
        ) : isError ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load notifications."}
            onRetry={() => void refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="You're all caught up"
            body="No notifications match this filter right now."
          />
        ) : (
          <View style={{ gap: spacing.md }}>
            {filtered.map((n, idx) => {
              const cat = CAT_META[n.category] ?? CAT_META.announcement!;
              return (
                <FadeSlideIn key={n.id} delay={idx * 40}>
                  <AnimatedPressable
                    onPress={() => {
                      if (!n.isRead) readMutation.mutate(n.id);
                    }}
                    style={[styles.card, !n.isRead && styles.unreadCard]}
                  >
                    {!n.isRead ? <View style={styles.unreadStripe} /> : null}
                    <View style={[styles.catIcon, { backgroundColor: cat.bg }]}>
                      <Ionicons name={cat.icon} size={20} color={cat.fg} />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.catLabel, { color: cat.fg }]}>{cat.label}</Text>
                        <Text style={styles.meta}>{n.timeLabel}</Text>
                      </View>
                      <Text style={styles.title}>{n.title}</Text>
                      <Text style={styles.body}>{n.body}</Text>
                    </View>
                  </AnimatedPressable>
                </FadeSlideIn>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 40 },
  headerActionBtn: {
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
  headerActionText: { fontSize: 12, fontWeight: "700", color: colors.primary },
  tabs: { flexDirection: "row", gap: spacing.sm },
  tab: {
    minHeight: 38,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  tabText: { fontSize: 12, fontWeight: "600", color: colors.muted },
  tabTextActive: { color: "#FFFFFF" },
  toolbarRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toolbarHint: { fontSize: 12, color: colors.muted },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
    backgroundColor: colors.errorSoft,
  },
  clearBtnText: { fontSize: 12, fontWeight: "600", color: colors.error },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    overflow: "hidden",
    ...cardShadow,
  },
  unreadCard: {
    backgroundColor: "#F9FBFF",
    borderColor: colors.primaryBorder,
  },
  unreadStripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: colors.primary,
  },
  catIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catLabel: { fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.4 },
  title: { fontSize: 15, fontWeight: "700", color: colors.text },
  body: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  meta: { fontSize: 11.5, color: colors.muted },
});
