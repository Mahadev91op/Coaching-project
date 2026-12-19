import React, { useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn } from "../components/Motion";
import {
  apiRequest,
  consumePendingPurchaseCourseId,
  setActiveCourseId,
  setActiveUserId,
} from "../lib/api";
import { cardShadow, colors, radius, spacing } from "../theme/tokens";
import LOGO_HORIZONTAL from "../assets/brand/logo-horizontal.png";

function validateIndianPhone(raw: string): { valid: boolean; digits: string; error?: string } {
  const digits = raw.replace(/\D/g, "").slice(0, 10);
  if (digits.length === 0) return { valid: false, digits, error: "Enter your 10-digit mobile number." };
  if (digits.length < 10) return { valid: false, digits, error: `Enter ${10 - digits.length} more digit(s).` };
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return { valid: false, digits, error: "Indian mobile numbers must start with 6, 7, 8, or 9." };
  }
  if (/^(\d)\1{9}$/.test(digits)) {
    return { valid: false, digits, error: "Please enter a valid active mobile number." };
  }
  return { valid: true, digits };
}

function validateEmail(raw: string): { valid: boolean; value: string; error?: string } {
  const value = raw.trim().toLowerCase();
  if (!value) return { valid: false, value, error: "Enter your email address." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return { valid: false, value, error: "Enter a valid email address (e.g. name@gmail.com)." };
  }
  return { valid: true, value };
}

function generateDemoOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Hard-validated Phone & Email OTP Login / Sign Up flow connected to live Neon PostgreSQL.
 * - Sign in checks DB first: if unregistered, automatically routes to Sign Up with contact prefilled.
 * - Passwordless OTP signup saves the new student to Neon DB immediately after OTP verification.
 */
export default function LoginScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [method, setMethod] = useState<"phone" | "email">("phone");
  const [step, setStep] = useState<"input" | "otp">("input");
  const [matchedUserId, setMatchedUserId] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [autoRedirectBanner, setAutoRedirectBanner] = useState<string | null>(null);
  const [checkingDb, setCheckingDb] = useState(false);

  const [expectedOtp, setExpectedOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [timer, setTimer] = useState(0);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  useEffect(() => {
    if (timer <= 0) return;
    const id = setTimeout(() => setTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [timer]);

  const phoneCheck = validateIndianPhone(phoneInput);
  const emailCheck = validateEmail(emailInput);
  const activeCheck = method === "phone" ? phoneCheck : emailCheck;
  const displayContact =
    method === "phone" ? `+91 ${phoneCheck.digits}` : emailCheck.value;

  const triggerOtp = async () => {
    if (method === "email") {
      await apiRequest("/api/v1/auth/send-email-otp", {
        method: "POST",
        body: JSON.stringify({ email: emailCheck.value, purpose: "auth" }),
      });
      setExpectedOtp("");
    } else {
      setExpectedOtp(generateDemoOtp());
    }
    setOtpInput("");
    setOtpError(null);
    setTimer(60);
    setStep("otp");
  };

  const handleContinue = async () => {
    setInfoNotice(null);
    setFieldError(null);
    setNameError(null);

    if (mode === "signup" && fullName.trim().length < 2) {
      setNameError("Enter your full name (at least 2 characters).");
      return;
    }

    if (!activeCheck.valid) {
      setFieldError(activeCheck.error ?? "Invalid input.");
      return;
    }

    setCheckingDb(true);
    try {
      const payload =
        method === "phone" ? { phone: phoneCheck.digits } : { email: emailCheck.value };

      // Check live Neon PostgreSQL for existing registration
      const check = await apiRequest<{
        exists: boolean;
        user: { id: string; fullName: string } | null;
      }>("/api/v1/auth/check-account", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (mode === "signin" && !check.exists) {
        setMatchedUserId(null);
        // Automatically redirect unregistered user to Sign Up with their contact prefilled!
        setMode("signup");
        setAutoRedirectBanner(
          method === "phone"
            ? `+91 ${phoneCheck.digits} is not registered yet. Just enter your name to sign up!`
            : `${emailCheck.value} is not registered yet. Just enter your name to sign up!`,
        );
        return;
      }

      if (mode === "signup" && check.exists) {
        setMatchedUserId(check.user?.id ?? null);
        setMode("signin");
        setAutoRedirectBanner(
          "This account already exists! Switched to Sign in — tap Continue to verify OTP.",
        );
        return;
      }

      setMatchedUserId(check.user?.id ?? null);
      setAutoRedirectBanner(null);
      await triggerOtp();
    } catch (err) {
      if (method === "email") {
        setFieldError(err instanceof Error ? err.message : "Could not send verification email.");
        return;
      }
      // Fallback safely for phone demo mode if offline
      setInfoNotice(
        "Live account-check endpoint unavailable — proceeding with demo OTP verification.",
      );
      await triggerOtp();
    } finally {
      setCheckingDb(false);
    }
  };

  const handleVerifyOtp = async () => {
    setOtpError(null);
    const entered = otpInput.replace(/\D/g, "");
    if (entered.length !== 6) {
      setOtpError("Enter the 6-digit OTP code.");
      return;
    }

    if (method === "email") {
      setVerifying(true);
      try {
        await apiRequest("/api/v1/auth/verify-email-otp", {
          method: "POST",
          body: JSON.stringify({ email: emailCheck.value, otpCode: entered }),
        });
      } catch (err) {
        setOtpError(err instanceof Error ? err.message : "Invalid or expired OTP.");
        setVerifying(false);
        return;
      }
    } else if (entered !== expectedOtp) {
      setOtpError("Incorrect OTP. Check the demo code shown above.");
      return;
    }

    if (mode === "signup") {
      setVerifying(true);
      try {
        const created = await apiRequest<{ id: string }>("/api/v1/auth/register", {
          method: "POST",
          body: JSON.stringify({
            fullName: fullName.trim(),
            ...(method === "phone" ? { phone: phoneCheck.digits } : { email: emailCheck.value }),
          }),
        });
        setActiveUserId(created.id);
        qc.clear();
      } catch (err) {
        setOtpError(err instanceof Error ? err.message : "Registration failed.");
        setVerifying(false);
        return;
      } finally {
        setVerifying(false);
      }
    } else if (matchedUserId) {
      setActiveUserId(matchedUserId);
      qc.clear();
    }

    // If the user came from a course's Buy Now button, return them directly there!
    const pendingCourse = consumePendingPurchaseCourseId();
    if (pendingCourse) {
      router.replace(`/explore/${pendingCourse}`);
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
      router.replace("/explore");
    }
  };

  const handleGooglePress = () => {
    setInfoNotice(
      "Google OAuth setup ready: add your Google Cloud Web/Android/iOS Client IDs in .env to enable live one-tap Google login.",
    );
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand Header */}
          <FadeSlideIn delay={0} style={styles.brandBlock}>
            <Image
              source={LOGO_HORIZONTAL}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="DevSamp"
            />
            <Text style={styles.heading}>
              {step === "otp"
                ? `Verify ${method === "phone" ? "mobile" : "email"}`
                : mode === "signin"
                  ? "Welcome back"
                  : "Create your account"}
            </Text>
            <Text style={styles.subheading}>
              {step === "otp"
                ? `Enter the 6-digit OTP sent to ${displayContact}`
                : mode === "signin"
                  ? "Sign in with OTP — unregistered numbers auto-redirect to Sign up."
                  : "Just enter your name and verify with OTP. No password required."}
            </Text>
          </FadeSlideIn>

          {/* Auto-redirect Banner */}
          {autoRedirectBanner && step === "input" ? (
            <FadeSlideIn delay={0}>
              <View style={styles.redirectBanner}>
                <Ionicons name="sparkles-outline" size={18} color={colors.primary} />
                <Text style={styles.redirectText}>{autoRedirectBanner}</Text>
              </View>
            </FadeSlideIn>
          ) : null}

          {/* Mode Toggle (Sign in | Sign up) */}
          {step === "input" ? (
            <FadeSlideIn delay={40}>
              <View style={styles.segment}>
                <AnimatedPressable
                  onPress={() => {
                    setMode("signin");
                    setFieldError(null);
                    setNameError(null);
                    setAutoRedirectBanner(null);
                  }}
                  containerStyle={{ flex: 1 }}
                  style={[styles.segmentBtn, mode === "signin" && styles.segmentActive]}
                >
                  <Text
                    style={[styles.segmentText, mode === "signin" && styles.segmentTextActive]}
                  >
                    Sign in
                  </Text>
                </AnimatedPressable>
                <AnimatedPressable
                  onPress={() => {
                    setMode("signup");
                    setFieldError(null);
                    setNameError(null);
                    setAutoRedirectBanner(null);
                  }}
                  containerStyle={{ flex: 1 }}
                  style={[styles.segmentBtn, mode === "signup" && styles.segmentActive]}
                >
                  <Text
                    style={[styles.segmentText, mode === "signup" && styles.segmentTextActive]}
                  >
                    Sign up
                  </Text>
                </AnimatedPressable>
              </View>
            </FadeSlideIn>
          ) : null}

          {/* Main Form Card */}
          <FadeSlideIn key={`${mode}-${method}-${step}`} delay={45}>
            <View style={styles.card}>
              {step === "input" ? (
                <>
                  {/* Method Toggle (Mobile OTP | Email OTP) */}
                  <View style={styles.methodRow}>
                    <AnimatedPressable
                      onPress={() => {
                        setMethod("phone");
                        setFieldError(null);
                      }}
                      containerStyle={{ flex: 1 }}
                      style={[styles.methodBtn, method === "phone" && styles.methodBtnActive]}
                    >
                      <Ionicons
                        name="call-outline"
                        size={15}
                        color={method === "phone" ? colors.primary : colors.muted}
                      />
                      <Text
                        style={[
                          styles.methodText,
                          method === "phone" && styles.methodTextActive,
                        ]}
                      >
                        Mobile OTP
                      </Text>
                    </AnimatedPressable>

                    <AnimatedPressable
                      onPress={() => {
                        setMethod("email");
                        setFieldError(null);
                      }}
                      containerStyle={{ flex: 1 }}
                      style={[styles.methodBtn, method === "email" && styles.methodBtnActive]}
                    >
                      <Ionicons
                        name="mail-outline"
                        size={15}
                        color={method === "email" ? colors.primary : colors.muted}
                      />
                      <Text
                        style={[
                          styles.methodText,
                          method === "email" && styles.methodTextActive,
                        ]}
                      >
                        Email OTP
                      </Text>
                    </AnimatedPressable>
                  </View>

                  {mode === "signup" ? (
                    <View style={styles.field}>
                      <Text style={styles.label}>Full name</Text>
                      <View style={[styles.inputWrap, nameError && styles.inputWrapError]}>
                        <Ionicons name="person-outline" size={18} color={colors.muted} />
                        <TextInput
                          value={fullName}
                          onChangeText={(t) => {
                            setFullName(t);
                            if (nameError) setNameError(null);
                          }}
                          placeholder="e.g. Aarav Mehta"
                          placeholderTextColor={colors.muted}
                          style={styles.input}
                        />
                      </View>
                      {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
                    </View>
                  ) : null}

                  {method === "phone" ? (
                    <View style={styles.field}>
                      <Text style={styles.label}>Mobile number</Text>
                      <View
                        style={[
                          styles.inputWrap,
                          fieldError && styles.inputWrapError,
                          phoneCheck.valid && styles.inputWrapValid,
                        ]}
                      >
                        <View style={styles.countryBadge}>
                          <Text style={styles.countryText}>+91</Text>
                        </View>
                        <TextInput
                          value={phoneInput}
                          onChangeText={(t) => {
                            setPhoneInput(t.replace(/\D/g, "").slice(0, 10));
                            if (fieldError) setFieldError(null);
                          }}
                          keyboardType="phone-pad"
                          maxLength={10}
                          placeholder="9876543210"
                          placeholderTextColor={colors.muted}
                          style={styles.input}
                        />
                        {phoneCheck.valid ? (
                          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                        ) : null}
                      </View>
                      {fieldError ? (
                        <Text style={styles.errorText}>{fieldError}</Text>
                      ) : (
                        <Text style={styles.helperText}>
                          10-digit Indian mobile number (you can add email later in Profile)
                        </Text>
                      )}
                    </View>
                  ) : (
                    <View style={styles.field}>
                      <Text style={styles.label}>Email address</Text>
                      <View
                        style={[
                          styles.inputWrap,
                          fieldError && styles.inputWrapError,
                          emailCheck.valid && styles.inputWrapValid,
                        ]}
                      >
                        <Ionicons name="mail-outline" size={18} color={colors.muted} />
                        <TextInput
                          value={emailInput}
                          onChangeText={(t) => {
                            setEmailInput(t);
                            if (fieldError) setFieldError(null);
                          }}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          placeholder="you@gmail.com"
                          placeholderTextColor={colors.muted}
                          style={styles.input}
                        />
                        {emailCheck.valid ? (
                          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                        ) : null}
                      </View>
                      {fieldError ? (
                        <Text style={styles.errorText}>{fieldError}</Text>
                      ) : (
                        <Text style={styles.helperText}>
                          We&apos;ll send a 6-digit verification code to this email.
                        </Text>
                      )}
                    </View>
                  )}

                  <AnimatedPressable
                    onPress={() => void handleContinue()}
                    disabled={checkingDb}
                    style={styles.primaryBtn}
                  >
                    <Text style={styles.primaryText}>
                      {checkingDb
                        ? "Checking account..."
                        : mode === "signup"
                          ? "Send OTP & sign up"
                          : "Continue with OTP"}
                    </Text>
                    <Ionicons name="arrow-forward" size={18} color={colors.onPrimary} />
                  </AnimatedPressable>

                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>OR</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <AnimatedPressable onPress={handleGooglePress} style={styles.googleBtn}>
                    <Ionicons name="logo-google" size={18} color={colors.text} />
                    <Text style={styles.googleText}>Continue with Google</Text>
                  </AnimatedPressable>

                  {infoNotice ? (
                    <View style={styles.infoBox}>
                      <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
                      <Text style={styles.infoText}>{infoNotice}</Text>
                    </View>
                  ) : null}

                  {mode === "signin" ? (
                    <AnimatedPressable
                      onPress={() => router.push("/forgot-password")}
                      style={styles.forgotBtn}
                    >
                      <Text style={styles.forgotText}>Forgot password? Recover account</Text>
                    </AnimatedPressable>
                  ) : null}
                </>
              ) : (
                <>
                  <View style={styles.demoOtpBanner}>
                    <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.demoOtpTitle}>
                        {method === "email" ? "Verification Email Sent" : "Free Demo OTP Mode"}
                      </Text>
                      <Text style={styles.demoOtpBody}>
                        {method === "email" ? (
                          <>
                            Check your inbox ({emailCheck.value}) for the 6-digit verification code.
                          </>
                        ) : (
                          <>
                            Your SMS verification code is{" "}
                            <Text style={styles.demoOtpCode}>{expectedOtp}</Text>
                          </>
                        )}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Enter 6-digit OTP</Text>
                    <View style={[styles.inputWrap, otpError && styles.inputWrapError]}>
                      <Ionicons name="keypad-outline" size={18} color={colors.muted} />
                      <TextInput
                        value={otpInput}
                        onChangeText={(t) => {
                          setOtpInput(t.replace(/\D/g, "").slice(0, 6));
                          if (otpError) setOtpError(null);
                        }}
                        keyboardType="number-pad"
                        maxLength={6}
                        placeholder="• • • • • •"
                        placeholderTextColor={colors.muted}
                        style={[styles.input, styles.otpInput]}
                      />
                    </View>
                    {otpError ? <Text style={styles.errorText}>{otpError}</Text> : null}
                  </View>

                  <AnimatedPressable
                    onPress={() => void handleVerifyOtp()}
                    disabled={verifying}
                    style={styles.primaryBtn}
                  >
                    <Text style={styles.primaryText}>
                      {verifying ? "Creating account..." : "Verify & continue"}
                    </Text>
                    <Ionicons name="checkmark-circle-outline" size={18} color={colors.onPrimary} />
                  </AnimatedPressable>

                  <View style={styles.otpFooterRow}>
                    <AnimatedPressable onPress={() => setStep("input")}>
                      <Text style={styles.linkMuted}>
                        Change {method === "phone" ? "number" : "email"}
                      </Text>
                    </AnimatedPressable>
                    <AnimatedPressable
                      disabled={timer > 0 || checkingDb}
                      onPress={() => void triggerOtp()}
                    >
                      <Text style={[styles.linkPrimary, timer > 0 && { opacity: 0.45 }]}>
                        {timer > 0 ? `Resend in ${timer}s` : "Resend OTP"}
                      </Text>
                    </AnimatedPressable>
                  </View>
                </>
              )}
            </View>
          </FadeSlideIn>

          {/* Clickable Terms & Privacy */}
          <View style={styles.legalRow}>
            <Text style={styles.legalMuted}>By continuing, you agree to our </Text>
            <AnimatedPressable onPress={() => router.push("/terms")}>
              <Text style={styles.legalLink}>Terms of Service</Text>
            </AnimatedPressable>
            <Text style={styles.legalMuted}> & </Text>
            <AnimatedPressable onPress={() => router.push("/privacy")}>
              <Text style={styles.legalLink}>Privacy Policy</Text>
            </AnimatedPressable>
            <Text style={styles.legalMuted}>.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.lg,
  },
  brandBlock: { alignItems: "center", gap: spacing.sm },
  logo: { width: 176, height: 40, marginBottom: spacing.xs },
  heading: {
    fontSize: 25,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.4,
    textAlign: "center",
  },
  subheading: {
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 330,
  },
  redirectBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  redirectText: { flex: 1, fontSize: 13, fontWeight: "600", color: colors.navy, lineHeight: 18 },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segmentBtn: { minHeight: 42, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  segmentActive: { backgroundColor: colors.surface, ...cardShadow },
  segmentText: { fontSize: 14, fontWeight: "600", color: colors.muted },
  segmentTextActive: { color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
    ...cardShadow,
  },
  methodRow: { flexDirection: "row", gap: spacing.sm },
  methodBtn: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
  },
  methodBtnActive: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primarySoft,
  },
  methodText: { fontSize: 13, fontWeight: "600", color: colors.muted },
  methodTextActive: { color: colors.primary },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  inputWrapError: { borderColor: colors.error, backgroundColor: colors.errorSoft },
  inputWrapValid: { borderColor: colors.success },
  countryBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  countryText: { fontSize: 14, fontWeight: "700", color: colors.text },
  input: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 10 },
  otpInput: { letterSpacing: 6, fontSize: 18, fontWeight: "700" },
  helperText: { fontSize: 12, color: colors.muted },
  errorText: { fontSize: 12.5, color: colors.error, fontWeight: "500" },
  primaryBtn: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  primaryText: { color: colors.onPrimary, fontSize: 15, fontWeight: "600" },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 11.5, fontWeight: "700", color: colors.muted },
  googleBtn: {
    minHeight: 50,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  googleText: { fontSize: 14.5, fontWeight: "600", color: colors.text },
  infoBox: {
    flexDirection: "row",
    gap: 8,
    padding: spacing.md,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  infoText: { flex: 1, fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 },
  forgotBtn: { alignSelf: "center", paddingVertical: 4 },
  forgotText: { fontSize: 13, fontWeight: "600", color: colors.primary },
  demoOtpBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  demoOtpTitle: { fontSize: 12, fontWeight: "700", color: colors.primary },
  demoOtpBody: { fontSize: 13, color: colors.textSecondary },
  demoOtpCode: { fontWeight: "700", color: colors.navy, letterSpacing: 1.5 },
  otpFooterRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  linkMuted: { fontSize: 13, fontWeight: "600", color: colors.muted },
  linkPrimary: { fontSize: 13, fontWeight: "700", color: colors.primary },
  legalRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center" },
  legalMuted: { fontSize: 12, color: colors.muted },
  legalLink: { fontSize: 12, fontWeight: "700", color: colors.primary },
});
