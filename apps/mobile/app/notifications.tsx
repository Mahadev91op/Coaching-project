import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: string;
  timeLabel: string;
  isRead: boolean;
}

/**
 * 99–100. Notification Center & Read Status.
 */
export default function NotificationsScreen() {
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-notifications"],
    queryFn: () => apiRequest<NotificationItem[]>("/api/v1/student/notifications"),
  });

  const readMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/api/v1/student/notifications/${id}/read`, { method: "POST" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["student-notifications"] });
      void qc.invalidateQueries({ queryKey: ["student-home"] });
    },
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Notifications" subtitle="Tap to mark as read" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={120} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load notifications."}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={{ gap: spacing.md }}>
            {data.map((n, idx) => (
              <FadeSlideIn key={n.id} delay={idx * 45}>
                <AnimatedPressable
                  onPress={() => {
                    if (!n.isRead) readMutation.mutate(n.id);
                  }}
                  style={[styles.card, !n.isRead && styles.unreadCard]}
                >
                  <View style={styles.rowBetween}>
                    <StatusBadge
                      label={n.category.toUpperCase()}
                      tone={n.isRead ? "neutral" : "primary"}
                    />
                    <Text style={styles.meta}>{n.timeLabel}</Text>
                  </View>
                  <Text style={styles.title}>{n.title}</Text>
                  <Text style={styles.body}>{n.body}</Text>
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
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: 6,
  },
  unreadCard: {
    borderColor: colors.primary,
    backgroundColor: "#F8FAFF",
  },
  title: { fontSize: 15, fontWeight: "700", color: colors.text },
  body: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  meta: { fontSize: 12, color: colors.muted },
});
