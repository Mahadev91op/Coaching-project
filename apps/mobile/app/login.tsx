import React, { useState } from "react";
import { Image, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn } from "../components/Motion";
import { ScreenHeader } from "../components/UI";
import { colors, radius, spacing } from "../theme/tokens";

import LOGO_HORIZONTAL from "../assets/brand/logo-horizontal.png";

/**
 * 7–9. Login Screen (demo entry directly into live Neon-backed student workspace).
 */
export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("aarav.mehta@northbridge.edu");
  const [password, setPassword] = useState("••••••••");

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Sign in" subtitle="Northbridge Institute" />
      <FadeSlideIn style={styles.content}>
        <Image
          source={LOGO_HORIZONTAL}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="DevSamp"
        />
        <Text style={styles.heading}>Welcome back</Text>
        <Text style={styles.body}>
          Sign in to access your classes, notes, assignments, tests, and live progress.
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Email address</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.input}
          />
        </View>

        <AnimatedPressable onPress={() => router.replace("/(tabs)")} style={styles.primaryBtn}>
          <Text style={styles.primaryText}>Sign in to dashboard</Text>
        </AnimatedPressable>

        <Text style={styles.note}>
          Demo preview mode: data loads live from your Neon PostgreSQL database. Better Auth
          enforcement will be wired in the security hardening phase.
        </Text>
      </FadeSlideIn>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.xxl, gap: spacing.lg },
  logo: { width: 178, height: 40, marginBottom: spacing.xs },
  heading: { fontSize: 22, fontWeight: "700", color: colors.text },
  body: { fontSize: 14, color: colors.muted, lineHeight: 21 },
  field: { gap: spacing.xs },
  label: { fontSize: 13, fontWeight: "600", color: colors.text },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    fontSize: 15,
    color: colors.text,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  primaryText: { color: colors.onPrimary, fontSize: 15, fontWeight: "600" },
  note: { fontSize: 12, color: colors.muted, textAlign: "center", lineHeight: 18 },
});
