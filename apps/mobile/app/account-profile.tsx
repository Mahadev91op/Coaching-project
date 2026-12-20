import React, { useEffect, useState } from "react";
import { Image, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Notifications from "expo-notifications";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { ErrorState, ScreenHeader } from "../components/UI";
import { apiRequest, clearActiveUser, getActiveUserId } from "../lib/api";
import { cardShadow, colors, radius, spacing } from "../theme/tokens";
import LOGO_SYMBOL from "../assets/brand/logo-symbol.png";

interface ProfilePayload {
  tenant: { name: string };
  student: {
    fullName: string;
    email: string;
    phone: string | null;
    rollNumber: string | null;
    batchName: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
    guardianRelation: string | null;
    language: string;
    notificationsEnabled?: boolean;
  };
}

/**
 * Account Profile & Settings (accessible right after login from Explore, even before buying a course).
 * Distinct pre-enrollment layout sharing the clean modern DevSamp design language.
 */
export default function AccountProfileScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const userId = getActiveUserId();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("");
  const [language, setLanguage] = useState("English");

  const [notifAllowed, setNotifAllowed] = useState(false);
  const [notifBanner, setNotifBanner] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-profile", userId],
    queryFn: () => apiRequest<ProfilePayload>("/api/v1/student/profile"),
    enabled: Boolean(userId),
  });

  const enrollmentsQuery = useQuery({
    queryKey: ["account-enrollments", userId],
    queryFn: () => apiRequest<Array<{ courseId: string }>>("/api/v1/student/enrollments"),
    enabled: Boolean(userId),
  });

  useEffect(() => {
    if (typeof data?.student?.notificationsEnabled === "boolean") {
      setNotifAllowed(data.student.notificationsEnabled);
    }
  }, [data?.student?.notificationsEnabled]);

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, string | boolean>) =>
      apiRequest("/api/v1/student/profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setEditing(false);
      void qc.invalidateQueries({ queryKey: ["student-profile"] });
      void qc.invalidateQueries({ queryKey: ["student-home"] });
    },
  });

  const startEdit = () => {
    if (!data) return;
    setFullName(data.student.fullName);
    setPhone(data.student.phone ?? "");
    setGuardianName(data.student.guardianName ?? "");
    setGuardianPhone(data.student.guardianPhone ?? "");
    setGuardianRelation(data.student.guardianRelation ?? "");
    setLanguage(data.student.language || "English");
    setEditing(true);
  };

  const handleToggleNotifications = async () => {
    const nextState = !notifAllowed;
    if (Platform.OS !== "web" && nextState) {
      try {
        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("devsamp-reminders", {
            name: "DevSamp Class & Test Reminders",
            importance: Notifications.AndroidImportance.MAX,
            sound: "default",
            vibrationPattern: [0, 250, 250, 250],
          });
        }
        const { status: existing } = await Notifications.getPermissionsAsync();
        let finalStatus = existing;
        if (existing !== "granted") {
          const req = await Notifications.requestPermissionsAsync();
          finalStatus = req.status;
        }
        if (finalStatus !== "granted") {
          setNotifBanner("Please allow notifications in your phone settings.");
          return;
        }
        setNotifAllowed(true);
        updateMutation.mutate({ notificationsEnabled: true });
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "DevSamp Coaching · Reminders Active",
            body: "Notifications with sound are now enabled for your account.",
            sound: "default",
          },
          trigger: null,
        });
        setNotifBanner("Push notifications with sound enabled & saved!");
        return;
      } catch {
        // fall through cleanly
      }
    }
    setNotifAllowed(nextState);
    updateMutation.mutate({ notificationsEnabled: nextState });
    setNotifBanner(
      nextState
        ? "Notifications enabled & saved to your account."
        : "Push notifications paused & saved.",
    );
  };

  const hasVerifiedEmail =
    Boolean(data?.student.email) && !data!.student.email.endsWith("@pending.devsamp.local");
  const enrolledCount = enrollmentsQuery.data?.length ?? 0;

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScreenHeader
        title="My Account"
        subtitle="Profile, email linking & preferences"
        rightElement={
          <AnimatedPressable onPress={startEdit} style={styles.headerEditBtn}>
            <Ionicons name="create-outline" size={16} color={colors.text} />
            <Text style={styles.headerEditText}>Edit</Text>
          </AnimatedPressable>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <View style={{ gap: spacing.md }}>
            <SkeletonCard height={140} />
            <SkeletonCard height={110} />
          </View>
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Could not load account"}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            {/* Colorful Blue Gradient Account Hero Card */}
            <FadeSlideIn delay={0}>
              <LinearGradient
                colors={["#1D4ED8", "#2563EB", "#0EA5E9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroCard}
              >
                <View style={styles.heroTop}>
                  <View style={styles.logoFrame}>
                    <Image source={LOGO_SYMBOL} style={styles.logoImg} resizeMode="contain" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.heroName}>{data.student.fullName}</Text>
                    <Text style={styles.heroMeta}>
                      {data.student.rollNumber ?? "Student Account"} ·{" "}
                      {enrolledCount > 0 ? `${enrolledCount} Course(s)` : "Ready to Enroll"}
                    </Text>
                  </View>
                </View>

                <View style={styles.heroDivider} />

                <View style={styles.heroStats}>
                  <View style={styles.heroStatItem}>
                    <Ionicons name="call-outline" size={14} color="#DBEAFE" />
                    <Text style={styles.heroStatText}>
                      {data.student.phone ?? "No phone linked"}
                    </Text>
                  </View>
                  <View style={styles.heroStatItem}>
                    <Ionicons name="mail-outline" size={14} color="#DBEAFE" />
                    <Text style={styles.heroStatText} numberOfLines={1}>
                      {hasVerifiedEmail ? data.student.email : "Email not linked yet"}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </FadeSlideIn>

            {/* Course Status Banner */}
            <FadeSlideIn delay={40}>
              <View style={styles.courseStatusCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>
                    {enrolledCount > 0
                      ? `Enrolled in ${enrolledCount} batch${enrolledCount > 1 ? "es" : ""}`
                      : "First of all buy a course"}
                  </Text>
                  <Text style={styles.cardSub}>
                    {enrolledCount > 0
                      ? "Tap below to open your learning dashboard."
                      : "Browse & enroll in a batch to unlock classes, notes, and tests."}
                  </Text>
                </View>
                <AnimatedPressable
                  onPress={() => router.push(enrolledCount > 0 ? "/select-course" : "/explore")}
                  style={styles.darkBtn}
                >
                  <Text style={styles.darkBtnText}>
                    {enrolledCount > 0 ? "Dashboard" : "Browse"}
                  </Text>
                </AnimatedPressable>
              </View>
            </FadeSlideIn>

            {/* Inline Edit Form */}
            {editing ? (
              <FadeSlideIn delay={0}>
                <View style={styles.editCard}>
                  <Text style={styles.cardTitle}>Edit Account &amp; Guardian Details</Text>
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Full name"
                    style={styles.input}
                  />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="Phone number (+91 ...)"
                    keyboardType="phone-pad"
                    style={styles.input}
                  />
                  <TextInput
                    value={guardianName}
                    onChangeText={setGuardianName}
                    placeholder="Guardian name (optional)"
                    style={styles.input}
                  />
                  <TextInput
                    value={guardianPhone}
                    onChangeText={setGuardianPhone}
                    placeholder="Guardian phone (optional)"
                    keyboardType="phone-pad"
                    style={styles.input}
                  />
                  <TextInput
                    value={guardianRelation}
                    onChangeText={setGuardianRelation}
                    placeholder="Relation (Father / Mother / Guardian)"
                    style={styles.input}
                  />
                  <View style={styles.langRow}>
                    {(["English", "Hindi"] as const).map((lang) => (
                      <AnimatedPressable
                        key={lang}
                        onPress={() => setLanguage(lang)}
                        style={[styles.langChip, language === lang && styles.langChipActive]}
                      >
                        <Text
                          style={[
                            styles.langChipText,
                            language === lang && styles.langChipTextActive,
                          ]}
                        >
                          {lang}
                        </Text>
                      </AnimatedPressable>
                    ))}
                  </View>
                  <View style={styles.editActions}>
                    <AnimatedPressable
                      onPress={() => setEditing(false)}
                      containerStyle={{ flex: 1 }}
                      style={styles.cancelBtn}
                    >
                      <Text style={styles.cancelText}>Cancel</Text>
                    </AnimatedPressable>
                    <AnimatedPressable
                      onPress={() =>
                        updateMutation.mutate({
                          fullName: fullName.trim() || data.student.fullName,
                          phone: phone.trim(),
                          guardianName: guardianName.trim(),
                          guardianPhone: guardianPhone.trim(),
                          guardianRelation: guardianRelation.trim(),
                          language,
                        })
                      }
                      disabled={updateMutation.isPending}
                      containerStyle={{ flex: 1 }}
                      style={styles.saveBtn}
                    >
                      <Text style={styles.saveText}>
                        {updateMutation.isPending ? "Saving..." : "Save"}
                      </Text>
                    </AnimatedPressable>
                  </View>
                </View>
              </FadeSlideIn>
            ) : null}

            {/* Push Notification Allow Checkbox */}
            <FadeSlideIn delay={80}>
              <AnimatedPressable
                onPress={() => void handleToggleNotifications()}
                style={styles.notifCard}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
                  <View style={styles.notifIconBox}>
                    <Ionicons name="notifications-outline" size={20} color="#2563EB" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Allow Push Notifications</Text>
                    <Text style={styles.cardSub}>
                      Receive class, test &amp; fee alerts with sound
                    </Text>
                  </View>
                </View>
                <View style={[styles.checkbox, notifAllowed && styles.checkboxChecked]}>
                  {notifAllowed ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
                </View>
              </AnimatedPressable>
              {notifBanner ? <Text style={styles.notifBanner}>{notifBanner}</Text> : null}
            </FadeSlideIn>

            {/* Quick Account Links */}
            <FadeSlideIn delay={120}>
              <View style={styles.menuCard}>
                <AnimatedPressable onPress={() => router.push("/add-email")} style={styles.menuRow}>
                  <Ionicons name="mail-outline" size={18} color="#7C3AED" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.menuTitle}>
                      {hasVerifiedEmail
                        ? "Change / Verify Email (OTP)"
                        : "Add & Verify Email (OTP)"}
                    </Text>
                    <Text style={styles.menuSub}>
                      {hasVerifiedEmail
                        ? data.student.email
                        : "Link your email for email OTP login"}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                </AnimatedPressable>

                <AnimatedPressable onPress={() => router.push("/support")} style={styles.menuRow}>
                  <Ionicons name="help-buoy-outline" size={18} color="#059669" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.menuTitle}>Help &amp; Support</Text>
                    <Text style={styles.menuSub}>Raise or track a query</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                </AnimatedPressable>

                <AnimatedPressable
                  onPress={() => {
                    clearActiveUser();
                    qc.clear();
                    router.replace("/login");
                  }}
                  style={[styles.menuRow, { borderBottomWidth: 0 }]}
                >
                  <Ionicons name="log-out-outline" size={18} color="#DC2626" />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.menuTitle, { color: "#DC2626" }]}>Sign out</Text>
                    <Text style={styles.menuSub}>Switch or exit your account</Text>
                  </View>
                </AnimatedPressable>
              </View>
            </FadeSlideIn>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F4F8FF" },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  headerEditBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  headerEditText: { fontSize: 12, fontWeight: "700", color: "#1D4ED8" },
  heroCard: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    ...cardShadow,
  },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  logoFrame: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  logoImg: { width: 32, height: 32 },
  heroName: { fontSize: 19, fontWeight: "800", color: "#FFFFFF" },
  heroMeta: { fontSize: 12, color: "#DBEAFE", marginTop: 2 },
  heroDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.22)" },
  heroStats: { gap: 6 },
  heroStatItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroStatText: { fontSize: 12.5, color: "#EFF6FF", fontWeight: "500" },
  courseStatusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    padding: spacing.lg,
  },
  cardTitle: { fontSize: 14.5, fontWeight: "800", color: "#0F172A" },
  cardSub: { fontSize: 12, color: "#64748B", marginTop: 2 },
  darkBtn: {
    backgroundColor: "#2563EB",
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  darkBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  editCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    padding: spacing.lg,
    gap: 10,
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: "#0F172A",
  },
  langRow: { flexDirection: "row", gap: 10 },
  langChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: radius.md,
    paddingVertical: 9,
    alignItems: "center",
  },
  langChipActive: { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  langChipText: { fontSize: 13, fontWeight: "600", color: "#475569" },
  langChipTextActive: { color: "#FFFFFF" },
  editActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  cancelBtn: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: radius.md,
    paddingVertical: 11,
    alignItems: "center",
  },
  cancelText: { fontSize: 13, fontWeight: "700", color: "#475569" },
  saveBtn: {
    backgroundColor: "#2563EB",
    borderRadius: radius.md,
    paddingVertical: 11,
    alignItems: "center",
  },
  saveText: { fontSize: 13, fontWeight: "700", color: "#FFFFFF" },
  notifCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    padding: spacing.lg,
  },
  notifIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#BFDBFE",
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  notifBanner: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "600",
    color: "#1D4ED8",
    paddingHorizontal: 4,
  },
  menuCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  menuTitle: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  menuSub: { fontSize: 11.5, color: "#64748B", marginTop: 1 },
});
