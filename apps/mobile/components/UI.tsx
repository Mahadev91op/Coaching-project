import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors, radius, spacing } from "../theme/tokens";
import { AnimatedPressable } from "./Motion";
import LOGO_SYMBOL from "../assets/brand/logo-symbol.png";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightElement?: React.ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  showBack = true,
  rightElement,
}: ScreenHeaderProps) {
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
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </AnimatedPressable>
        ) : (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel="Explore courses"
            onPress={() => router.push("/explore")}
            style={styles.brandBtn}
          >
            <Image
              source={LOGO_SYMBOL}
              style={styles.brandImg}
              resizeMode="contain"
              accessibilityLabel="DevSamp"
            />
          </AnimatedPressable>
        )}
        <View style={styles.titles}>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
        </View>
      </View>
      {rightElement ? <View style={styles.right}>{rightElement}</View> : null}
    </View>
  );
}

type BadgeTone = "primary" | "success" | "warning" | "error" | "neutral";

const toneStyles: Record<BadgeTone, { bg: string; fg: string }> = {
  primary: { bg: colors.primarySoft, fg: colors.primary },
  success: { bg: colors.successSoft, fg: colors.onSuccessContainer },
  warning: { bg: colors.warningSoft, fg: colors.onWarningContainer },
  error: { bg: colors.errorSoft, fg: colors.onErrorContainer },
  neutral: { bg: colors.surfaceSubtle, fg: colors.textSecondary },
};

export function StatusBadge({
  label,
  tone = "neutral",
  dot,
}: {
  label: string;
  tone?: BadgeTone;
  dot?: React.ReactNode;
}) {
  const palette = toneStyles[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {dot}
      <Text style={[styles.badgeText, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.stateBox}>
      <View style={styles.stateIconWrap}>
        <Ionicons name="cloud-offline-outline" size={24} color={colors.error} />
      </View>
      <Text style={styles.stateTitle}>Unable to load data</Text>
      <Text style={styles.stateBody}>{message}</Text>
      {onRetry ? (
        <AnimatedPressable onPress={onRetry} style={styles.retryBtn}>
          <Ionicons name="refresh" size={16} color={colors.onPrimary} />
          <Text style={styles.retryText}>Try again</Text>
        </AnimatedPressable>
      ) : null}
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.stateBox}>
      <View style={[styles.stateIconWrap, { backgroundColor: colors.surfaceSubtle }]}>
        <Ionicons name="folder-open-outline" size={24} color={colors.muted} />
      </View>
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
    minHeight: 62,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  right: {
    flexShrink: 0,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.canvas,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  brandBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  brandImg: {
    width: 24,
    height: 22,
  },
  titles: { flex: 1, gap: 1 },
  subtitle: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: "500",
  },
  title: {
    fontSize: 18,
    color: colors.text,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  stateBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
    alignItems: "center",
    gap: spacing.sm,
  },
  stateIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.errorSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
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
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  retryText: {
    color: colors.onPrimary,
    fontWeight: "600",
    fontSize: 14,
  },
});
