import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn } from "../components/Motion";
import { ScreenHeader } from "../components/UI";
import { cardShadow, colors, radius, spacing } from "../theme/tokens";

/**
 * Working Forgot Password / Account Recovery flow (Phone -> Demo OTP -> New Password -> Done).
 */
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "otp" | "reset" | "done">("phone");
  const [phone, setPhone] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  const sendOtp = () => {
    setError(null);
    const digits = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setDemoOtp(String(Math.floor(100000 + Math.random() * 900000)));
    setStep("otp");
  };

  const verifyOtp = () => {
    setError(null);
    if (otpInput.replace(/\D/g, "") !== demoOtp) {
      setError("OTP does not match the demo code shown above.");
      return;
    }
    setStep("reset");
  };

  const savePassword = () => {
    setError(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setStep("done");
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Recover Account" subtitle="Reset password via OTP" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <FadeSlideIn key={step}>
          <View style={styles.card}>
            {step === "phone" ? (
              <>
                <Text style={styles.title}>Forgot your password?</Text>
                <Text style={styles.body}>
                  Enter your registered mobile number to receive a 6-digit recovery OTP.
                </Text>
                <View style={styles.inputWrap}>
                  <Text style={styles.prefix}>+91</Text>
                  <TextInput
                    value={phone}
                    onChangeText={(t) => setPhone(t.replace(/\D/g, "").slice(0, 10))}
                    keyboardType="phone-pad"
                    maxLength={10}
                    placeholder="9876543210"
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                </View>
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <AnimatedPressable onPress={sendOtp} style={styles.primaryBtn}>
                  <Text style={styles.primaryText}>Send recovery OTP</Text>
                </AnimatedPressable>
              </>
            ) : step === "otp" ? (
              <>
                <View style={styles.otpBanner}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
                  <Text style={styles.otpBannerText}>
                    Demo OTP: <Text style={styles.otpCode}>{demoOtp}</Text>
                  </Text>
                </View>
                <Text style={styles.title}>Enter OTP</Text>
                <Text style={styles.body}>Sent to +91 {phone}</Text>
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
                <AnimatedPressable onPress={verifyOtp} style={styles.primaryBtn}>
                  <Text style={styles.primaryText}>Verify OTP</Text>
                </AnimatedPressable>
              </>
            ) : step === "reset" ? (
              <>
                <Text style={styles.title}>Set new password</Text>
                <Text style={styles.body}>Choose a strong password for your account.</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    placeholder="New password (min 6 chars)"
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                </View>
                <View style={styles.inputWrap}>
                  <TextInput
                    value={confirm}
                    onChangeText={setConfirm}
                    secureTextEntry
                    placeholder="Confirm new password"
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                </View>
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <AnimatedPressable onPress={savePassword} style={styles.primaryBtn}>
                  <Text style={styles.primaryText}>Update password</Text>
                </AnimatedPressable>
              </>
            ) : (
              <View style={styles.doneWrap}>
                <View style={styles.doneIcon}>
                  <Ionicons name="checkmark-circle" size={44} color={colors.success} />
                </View>
                <Text style={styles.title}>Password updated!</Text>
                <Text style={[styles.body, { textAlign: "center" }]}>
                  Your account has been recovered successfully. You can now sign in with your mobile
                  number.
                </Text>
                <AnimatedPressable
                  onPress={() => router.replace("/login")}
                  style={[styles.primaryBtn, { width: "100%" }]}
                >
                  <Text style={styles.primaryText}>Back to sign in</Text>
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
  scroll: { padding: spacing.xl, gap: spacing.lg },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
    ...cardShadow,
  },
  title: { fontSize: 20, fontWeight: "700", color: colors.text },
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
  prefix: { fontSize: 14, fontWeight: "700", color: colors.text },
  input: { flex: 1, fontSize: 15, color: colors.text },
  error: { fontSize: 12.5, color: colors.error, fontWeight: "500" },
  otpBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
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
  doneIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.successSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
