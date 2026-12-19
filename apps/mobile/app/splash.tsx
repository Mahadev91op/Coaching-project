import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, spacing } from "../theme/tokens";

/**
 * 1. Splash Screen — exact Stitch design & sweep progress animation.
 */
export default function SplashScreen() {
  const router = useRouter();
  const sweep = useRef(new Animated.Value(-1)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 380,
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1.5,
        duration: 1300,
        easing: Easing.bezier(0.2, 0, 0, 1),
        useNativeDriver: true,
      }),
    );
    loop.start();

    const timer = setTimeout(() => {
      router.replace("/onboarding");
    }, 1500);

    return () => {
      loop.stop();
      clearTimeout(timer);
    };
  }, [fade, router, sweep]);

  const translateX = sweep.interpolate({
    inputRange: [-1, 1.5],
    outputRange: [-90, 160],
  });

  return (
    <SafeAreaView style={styles.root}>
      <Animated.View style={[styles.center, { opacity: fade }]}>
        <View style={styles.brandMark}>
          <Text style={styles.brandIcon}>🎓</Text>
        </View>
        <Text style={styles.title}>DevSamp</Text>
        <Text style={styles.subtitle}>Connected learning for modern institutes</Text>
        <View style={styles.track}>
          <Animated.View style={[styles.bar, { transform: [{ translateX }] }]} />
        </View>
      </Animated.View>
      <View style={styles.footer}>
        <Text style={styles.footerMuted}>Verifying workspace & session</Text>
        <Text style={styles.footerVersion}>Version 2.4.0</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
  },
  brandMark: {
    width: 80,
    height: 80,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    marginBottom: spacing.sm,
  },
  brandIcon: {
    fontSize: 38,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: colors.muted,
    textAlign: "center",
  },
  track: {
    width: 160,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: radius.full,
    overflow: "hidden",
    marginTop: spacing.md,
  },
  bar: {
    width: 80,
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  footer: {
    alignItems: "center",
    gap: 4,
  },
  footerMuted: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: "500",
  },
  footerVersion: {
    fontSize: 12,
    color: colors.muted,
  },
});
