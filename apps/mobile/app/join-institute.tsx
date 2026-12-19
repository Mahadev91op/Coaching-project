import React, { useState } from "react";
import { Image, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn } from "../components/Motion";
import { ScreenHeader } from "../components/UI";
import { apiRequest, setActiveTenantCode } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

import LOGO_HORIZONTAL from "../assets/brand/logo-horizontal.png";

/**
 * 5–6. Join Institute — verifies institute code directly against live Neon DB.
 */
export default function JoinInstituteScreen() {
  const router = useRouter();
  const [code, setCode] = useState("NORTH1");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    setError(null);
    setLoading(true);
    try {
      const tenant = await apiRequest<{ name: string; joinCode: string }>(
        "/api/v1/auth/join-institute",
        {
          method: "POST",
          body: JSON.stringify({ code }),
        },
      );
      setActiveTenantCode(tenant.joinCode);
      router.push("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify institute code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Join Institute" subtitle="Enter workspace code" />
      <FadeSlideIn style={styles.content}>
        <Image
          source={LOGO_HORIZONTAL}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="DevSamp"
        />
        <Text style={styles.heading}>Find your coaching institute</Text>
        <Text style={styles.body}>
          Enter the unique code shared by your institute admin. For the live database demo, use{" "}
          <Text style={styles.codeHighlight}>NORTH1</Text>.
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Institute Code</Text>
          <TextInput
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            placeholder="e.g. NORTH1"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <AnimatedPressable onPress={handleVerify} disabled={loading} style={styles.primaryBtn}>
          <Text style={styles.primaryText}>
            {loading ? "Verifying in database..." : "Continue to login"}
          </Text>
        </AnimatedPressable>
      </FadeSlideIn>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.xxl, gap: spacing.lg },
  logo: { width: 152, height: 38, marginBottom: spacing.xs },
  heading: { fontSize: 22, fontWeight: "700", color: colors.text },
  body: { fontSize: 14, color: colors.muted, lineHeight: 21 },
  codeHighlight: { color: colors.primary, fontWeight: "700" },
  field: { gap: spacing.sm },
  label: { fontSize: 13, fontWeight: "600", color: colors.text },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 1,
    color: colors.text,
  },
  errorText: { fontSize: 13, color: colors.error, fontWeight: "500" },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  primaryText: { color: colors.onPrimary, fontSize: 15, fontWeight: "600" },
});
