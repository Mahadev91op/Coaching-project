import React, { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn } from "../components/Motion";
import { colors, radius, spacing } from "../theme/tokens";
import LOGO_HORIZONTAL from "../assets/brand/logo-horizontal.png";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const SLIDES: Array<{
  icon: IconName;
  eyebrow: string;
  title: string;
  body: string;
  tintBg: string;
  tintFg: string;
}> = [
  {
    icon: "school-outline",
    eyebrow: "Welcome to DevSamp",
    title: "Your entire coaching institute in one app",
    body: "Access recorded lectures, live classes, study notes, assignments, tests, and fees in a single clean workspace.",
    tintBg: colors.primarySoft,
    tintFg: colors.primary,
  },
  {
    icon: "play-circle-outline",
    eyebrow: "Learn Anywhere",
    title: "Stream recorded & live classes smoothly",
    body: "Pick up right where you left off with structured chapters, instant notes, and timely class reminders.",
    tintBg: colors.successSoft,
    tintFg: colors.success,
  },
  {
    icon: "analytics-outline",
    eyebrow: "Track Progress",
    title: "Stay ahead on tests & attendance",
    body: "Review detailed answer explanations, submit assignments on time, and watch your accuracy climb.",
    tintBg: colors.warningSoft,
    tintFg: colors.warning,
  },
];

/**
 * 2–4. Onboarding Flow — crisp vector artwork, generous button padding, smooth transitions.
 */
export default function OnboardingScreen() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const current = SLIDES[step] ?? SLIDES[0]!;

  const handleNext = () => {
    if (step < SLIDES.length - 1) {
      setStep((prev) => prev + 1);
    } else {
      router.push("/login");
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

      <FadeSlideIn key={step} style={styles.center}>
        <View style={[styles.iconOuter, { backgroundColor: current.tintBg }]}>
          <Ionicons name={current.icon} size={46} color={current.tintFg} />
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
            {step === SLIDES.length - 1 ? "Get started" : "Continue"}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={colors.onPrimary} />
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
    backgroundColor: colors.surface,
    justifyContent: "space-between",
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xl,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 44,
  },
  logo: {
    width: 156,
    height: 35,
  },
  skipBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  skipText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.muted,
  },
  center: {
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    gap: spacing.md,
  },
  iconOuter: {
    width: 104,
    height: 104,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: {
    fontSize: 25,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    lineHeight: 33,
    letterSpacing: -0.4,
  },
  body: {
    fontSize: 15,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 23,
    maxWidth: 340,
  },
  footer: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  dot: {
    height: 7,
    borderRadius: radius.full,
  },
  dotActive: {
    width: 26,
    backgroundColor: colors.primary,
  },
  dotIdle: {
    width: 7,
    backgroundColor: colors.borderStrong,
  },
  primaryBtn: {
    minHeight: 52,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  primaryText: {
    color: colors.onPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  secondaryBtn: {
    minHeight: 50,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },
});
