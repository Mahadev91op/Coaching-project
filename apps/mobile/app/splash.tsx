import React, { useEffect, useRef } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, spacing } from "../theme/tokens";

import { apiRequest, hydrateSession, setActiveCourseId } from "../lib/api";
import LOGO_STACKED from "../assets/brand/logo-stacked.png";

/**
 * 1. Splash Screen — official DevSamp Strata Stack logo & smooth sweep progress bar.
 */
export default function SplashScreen() {
  const router = useRouter();
  const sweep = useRef(new Animated.Value(-1)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 420,
        easing: Easing.bezier(0.2, 0, 0, 1),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        speed: 18,
        bounciness: 5,
        useNativeDriver: true,
      }),
    ]).start();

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
      void (async () => {
        const { userId, courseId } = await hydrateSession();
        if (!userId) {
          router.replace("/explore");
          return;
        }
        try {
          const enrollments = await apiRequest<Array<{ courseId: string }>>(
            "/api/v1/student/enrollments",
          );
          if (enrollments.length === 0) {
            router.replace("/explore");
          } else if (enrollments.length === 1 && enrollments[0]) {
            setActiveCourseId(enrollments[0].courseId);
            router.replace("/(tabs)");
          } else {
            router.replace("/select-course");
          }
        } catch {
          // Keep persisted login intact even if API is temporarily unreachable
          if (courseId) {
            router.replace("/(tabs)");
          } else {
            router.replace("/explore");
          }
        }
      })();
    }, 1200);

    return () => {
      loop.stop();
      clearTimeout(timer);
    };
  }, [fade, router, scale, sweep]);

  const translateX = sweep.interpolate({
    inputRange: [-1, 1.5],
    outputRange: [-90, 160],
  });

  return (
    <SafeAreaView style={styles.root}>
      <Animated.View style={[styles.center, { opacity: fade, transform: [{ scale }] }]}>
        <Image
          source={LOGO_STACKED}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="DevSamp"
        />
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
    backgroundColor: "#FFFFFF",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.lg,
  },
  logo: {
    width: 228,
    height: 144,
  },
  subtitle: {
    fontSize: 15,
    color: colors.muted,
    textAlign: "center",
  },
  track: {
    width: 160,
    height: 5,
    backgroundColor: colors.border,
    borderRadius: radius.full,
    overflow: "hidden",
    marginTop: spacing.xs,
  },
  bar: {
    width: 80,
    height: "100%",
    backgroundColor: "#155EEF",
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
