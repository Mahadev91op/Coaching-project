import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, radius, spacing } from "../theme/tokens";
import { AnimatedPressable } from "./Motion";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightElement?: React.ReactNode;
}

export function ScreenHeader({ title, subtitle, showBack = true, rightElement }: ScreenHeaderProps) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {showBack ? (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Text style={styles.backText}>←</Text>
          </AnimatedPressable>
        ) : null}
        <View style={styles.titles}>
          {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
        </View>
      </View>
      {rightElement ? <View>{rightElement}</View> : null}
    </View>
  );
}

type BadgeTone = "primary" | "success" | "warning" | "error" | "neutral";

const toneStyles: Record<BadgeTone, { bg: string; fg: string }> = {
  primary: { bg: colors.primaryContainer, fg: colors.primary },
  success: { bg: colors.successContainer, fg: colors.onSuccessContainer },
  warning: { bg: colors.warningContainer, fg: colors.onWarningContainer },
  error: { bg: colors.errorContainer, fg: colors.onErrorContainer },
  neutral: { bg: colors.surfaceSubtle, fg: colors.muted },
};

export function StatusBadge({ label, tone = "neutral", dot }: { label: string; tone?: BadgeTone; dot?: React.ReactNode }) {
  const palette = toneStyles[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {dot}
      <Text style={[styles.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.stateBox}>
      <Text style={styles.stateTitle}>Unable to load data</Text>
      <Text style={styles.stateBody}>{message}</Text>
      {onRetry ? (
        <AnimatedPressable onPress={onRetry} style={styles.retryBtn}>
          <Text style={styles.retryText}>Try again</Text>
        </AnimatedPressable>
      ) : null}
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.stateBox}>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  backText: {
    fontSize: 18,
    color: colors.text,
    fontWeight: "600",
  },
  titles: { flex: 1 },
  subtitle: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: "500",
  },
  title: {
    fontSize: 18,
    color: colors.text,
    fontWeight: "700",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  stateBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    alignItems: "center",
    gap: spacing.sm,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  stateBody: {
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  retryText: {
    color: colors.onPrimary,
    fontWeight: "600",
    fontSize: 14,
  },
});
