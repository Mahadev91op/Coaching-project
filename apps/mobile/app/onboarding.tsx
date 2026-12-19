import React, { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn } from "../components/Motion";
import { colors, radius, spacing } from "../theme/tokens";

const SLIDES = [
  {
    icon: "📚",
    eyebrow: "Welcome to DevSamp",
    title: "Your coaching institute in one clean app",
    body: "Access recorded lectures, live classes, study notes, assignments, tests, and fees from one connected workspace.",
  },
  {
    icon: "🎬",
    eyebrow: "Learn Anywhere",
    title: "Watch recorded & live classes seamlessly",
    body: "Pick up right where you left off with structured chapters, instant notes, and real-time class reminders.",
  },
  {
    icon: "📈",
    eyebrow: "Track Progress",
    title: "Stay ahead on tests & attendance",
    body: "Measure accuracy, review detailed answer explanations, submit assignments, and track attendance effortlessly.",
  },
];

import LOGO_HORIZONTAL from "../assets/brand/logo-horizontal.png";

/**
 * 2–4. Onboarding Flow (Welcome, Learn Anywhere, Track Progress).
 */
export default function OnboardingScreen() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const current = SLIDES[step] ?? SLIDES[0]!;

  const handleNext = () => {
    if (step < SLIDES.length - 1) {
      setStep((prev) => prev + 1);
    } else {
      router.push("/join-institute");
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.topRow}>
        <Image
          source={LOGO_HORIZONTAL}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="DevSamp"
        />
        <AnimatedPressable onPress={() => router.replace("/(tabs)")} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip</Text>
        </AnimatedPressable>
      </View>

      <FadeSlideIn key={step} style={styles.cardWrap}>
        <View style={styles.iconCircle}>
          <Text style={styles.icon}>{current.icon}</Text>
        </View>
        <Text style={styles.eyebrow}>{current.eyebrow}</Text>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.body}>{current.body}</Text>
      </FadeSlideIn>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.eyebrow}
              style={[styles.dot, idx === step ? styles.dotActive : styles.dotIdle]}
            />
          ))}
        </View>

        <AnimatedPressable onPress={handleNext} style={styles.primaryBtn}>
          <Text style={styles.primaryText}>
            {step === SLIDES.length - 1 ? "Join your institute" : "Continue"}
          </Text>
        </AnimatedPressable>

        <AnimatedPressable onPress={() => router.push("/login")} style={styles.secondaryBtn}>
          <Text style={styles.secondaryText}>I already have an account</Text>
        </AnimatedPressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
    justifyContent: "space-between",
    padding: spacing.xxl,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    width: 156,
    height: 35,
  },
  skipBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  skipText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.muted,
  },
  cardWrap: {
    alignItems: "center",
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  iconCircle: {
    width: 108,
    height: 108,
    borderRadius: 32,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  icon: { fontSize: 48 },
  eyebrow: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    lineHeight: 34,
  },
  body: {
    fontSize: 15,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 22,
  },
  footer: {
    gap: spacing.md,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  dot: {
    height: 8,
    borderRadius: radius.full,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
  dotIdle: {
    width: 8,
    backgroundColor: colors.borderStrong,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: "center",
  },
  primaryText: {
    color: colors.onPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  secondaryBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    borderRadius: radius.md,
    alignItems: "center",
  },
  secondaryText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
});
