import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn } from "../components/Motion";
import { ScreenHeader } from "../components/UI";
import { apiRequest } from "../lib/api";
import { cardShadow, colors, radius, spacing } from "../theme/tokens";

/**
 * Add or Verify Email via 6-digit Email OTP (saved live to Neon PostgreSQL).
 */
export default function AddEmailScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const [step, setStep] = useState<"email" | "otp" | "done">("email");
  const [email, setEmail] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (verifiedEmail: string) =>
      apiRequest("/api/v1/student/profile", {
        method: "PATCH",
        body: JSON.stringify({ email: verifiedEmail }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["student-profile"] });
      void qc.invalidateQueries({ queryKey: ["student-home"] });
      setStep("done");
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Could not save email.");
    },
  });

  const handleSendOtp = async () => {
    setError(null);
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setError("Enter a valid email address (e.g. name@gmail.com).");
      return;
    }
    setSendingOtp(true);
    try {
      await apiRequest("/api/v1/auth/send-email-otp", {
        method: "POST",
        body: JSON.stringify({ email: cleaned, purpose: "verify_email" }),
      });
      setEmail(cleaned);
      setOtpInput("");
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send verification email.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerify = async () => {
    setError(null);
    const cleanedOtp = otpInput.replace(/\D/g, "");
    if (cleanedOtp.length !== 6) {
      setError("Enter the 6-digit OTP sent to your email.");
      return;
    }
    setVerifyingOtp(true);
    try {
      await apiRequest("/api/v1/auth/verify-email-otp", {
        method: "POST",
        body: JSON.stringify({ email, otpCode: cleanedOtp }),
      });
      saveMutation.mutate(email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired OTP.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Add / Verify Email" subtitle="Required for email OTP login" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <FadeSlideIn key={step}>
          <View style={styles.card}>
            {step === "email" ? (
              <>
                <Text style={styles.title}>Link your email address</Text>
                <Text style={styles.body}>
                  Add your email and verify it with a 6-digit OTP so you can also sign in with email
                  and receive fee receipts & alerts.
                </Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="mail-outline" size={18} color={colors.muted} />
                  <TextInput
                    value={email}
                    onChangeText={(t) => {
                      setEmail(t);
                      if (error) setError(null);
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="you@gmail.com"
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                </View>
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <AnimatedPressable
                  onPress={() => void handleSendOtp()}
                  disabled={sendingOtp}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryText}>
                    {sendingOtp ? "Sending OTP..." : "Send email OTP"}
                  </Text>
                </AnimatedPressable>
              </>
            ) : step === "otp" ? (
              <>
                <View style={styles.otpBanner}>
                  <Ionicons name="mail-outline" size={18} color={colors.primary} />
                  <Text style={styles.otpBannerText}>
                    Check your inbox (<Text style={styles.otpCode}>{email}</Text>) for the 6-digit
                    code.
                  </Text>
                </View>
                <Text style={styles.title}>Verify {email}</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    value={otpInput}
                    onChangeText={(t) => setOtpInput(t.replace(/\D/g, "").slice(0, 6))}
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="6-digit OTP"
                    placeholderTextColor={colors.muted}
                    style={[styles.input, { letterSpacing: 5, fontWeight: "700" }]}
                  />
                </View>
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <AnimatedPressable
                  onPress={() => void handleVerify()}
                  disabled={verifyingOtp || saveMutation.isPending}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryText}>
                    {verifyingOtp || saveMutation.isPending
                      ? "Verifying & saving..."
                      : "Verify & save email"}
                  </Text>
                </AnimatedPressable>
              </>
            ) : (
              <View style={styles.doneWrap}>
                <Ionicons name="checkmark-circle" size={52} color={colors.success} />
                <Text style={styles.title}>Email verified!</Text>
                <Text style={[styles.body, { textAlign: "center" }]}>
                  {email} is now linked and verified in your profile.
                </Text>
                <AnimatedPressable
                  onPress={() => router.back()}
                  style={[styles.primaryBtn, { width: "100%" }]}
                >
                  <Text style={styles.primaryText}>Back to Profile</Text>
                </AnimatedPressable>
              </View>
            )}
          </View>
        </FadeSlideIn>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
    ...cardShadow,
  },
  title: { fontSize: 19, fontWeight: "700", color: colors.text },
  body: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 50,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  input: { flex: 1, fontSize: 15, color: colors.text },
  error: { fontSize: 12.5, color: colors.error, fontWeight: "500" },
  otpBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  otpBannerText: { fontSize: 13, color: colors.textSecondary },
  otpCode: { fontWeight: "700", color: colors.navy, letterSpacing: 1.5 },
  primaryBtn: {
    minHeight: 50,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: colors.onPrimary, fontSize: 15, fontWeight: "600" },
  doneWrap: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
});
