import React, { useEffect, useState } from "react";
import { Image, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Notifications from "expo-notifications";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../../components/Motion";
import { ErrorState, ScreenHeader } from "../../components/UI";
import { apiRequest, clearActiveUser, getActiveUserId } from "../../lib/api";
import { useTabBarScroll } from "../../lib/tabBarScroll";
import { cardShadow, colors, radius, spacing } from "../../theme/tokens";
import LOGO_SYMBOL from "../../assets/brand/logo-symbol.png";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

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

const MENU_ITEMS: Array<{
  label: string;
  sub: string;
  icon: IconName;
  tint: string;
  route:
    | "/my-courses"
    | "/explore"
    | "/add-email"
    | "/performance"
    | "/fees"
    | "/attendance"
    | "/timetable"
    | "/support"
    | "/terms"
    | "/privacy"
    | "/login";
}> = [
  {
    label: "My Enrolled Courses",
    sub: "Receipts & course switcher",
    icon: "book-outline",
    tint: "#155EEF",
    route: "/my-courses",
  },
  {
    label: "Explore More Courses",
    sub: "Browse catalog & batches",
    icon: "compass-outline",
    tint: "#079455",
    route: "/explore",
  },
  {
    label: "Add / Verify Email (OTP)",
    sub: "Link email for OTP login",
    icon: "mail-outline",
    tint: "#6938EF",
    route: "/add-email",
  },
  {
    label: "Performance & Certificates",
    sub: "Test accuracy & badges",
    icon: "trophy-outline",
    tint: "#DC6803",
    route: "/performance",
  },
  {
    label: "Fees & Payment History",
    sub: "Invoices & receipts",
    icon: "card-outline",
    tint: "#D92D20",
    route: "/fees",
  },
  {
    label: "Attendance Overview",
    sub: "Daily logs & percentage",
    icon: "calendar-outline",
    tint: "#079455",
    route: "/attendance",
  },
  {
    label: "Class Timetable",
    sub: "Weekly schedule",
    icon: "time-outline",
    tint: "#155EEF",
    route: "/timetable",
  },
  {
    label: "Help & Support Tickets",
    sub: "Raise or track issues",
    icon: "help-buoy-outline",
    tint: "#334155",
    route: "/support",
  },
  {
    label: "Terms of Service",
    sub: "Platform usage terms",
    icon: "document-text-outline",
    tint: "#64748B",
    route: "/terms",
  },
  {
    label: "Privacy Policy",
    sub: "Data protection policy",
    icon: "shield-checkmark-outline",
    tint: "#64748B",
    route: "/privacy",
  },
  {
    label: "Sign out",
    sub: "Switch or exit account",
    icon: "log-out-outline",
    tint: "#D92D20",
    route: "/login",
  },
];

/**
 * Unique Student Profile & Settings Page:
 * - Navy->Blue hero banner with Roll #, Batch, Phone & Email
 * - Full optional Edit Form (Name, Phone, Batch, Guardian Name/Phone/Relation, Language)
 * - Interactive Push Notification Allow checkbox + branded DevSamp notification preview
 */
export default function ProfileScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const scrollCtx = useTabBarScroll();
  const userId = getActiveUserId();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [batchName, setBatchName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("");
  const [language, setLanguage] = useState("English");

  const [notifAllowed, setNotifAllowed] = useState(false);
  const [notifBanner, setNotifBanner] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-profile", userId],
    queryFn: () => apiRequest<ProfilePayload>("/api/v1/student/profile"),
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
    setBatchName(data.student.batchName ?? "");
    setGuardianName(data.student.guardianName ?? "");
    setGuardianPhone(data.student.guardianPhone ?? "");
    setGuardianRelation(data.student.guardianRelation ?? "");
    setLanguage(data.student.language || "English");
    setEditing(true);
  };

  const handleToggleNotifications = async () => {
    const nextState = !notifAllowed;
    if (Platform.OS !== "web") {
      if (nextState) {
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
              body: "You'll receive class, test & fee alerts with sound just like Calendar!",
              sound: "default",
            },
            trigger: null,
          });
          setNotifBanner("Push notifications with sound enabled & saved!");
          return;
        } catch {
          setNotifBanner("Notifications enabled & saved to your account.");
          setNotifAllowed(true);
          updateMutation.mutate({ notificationsEnabled: true });
          return;
        }
      } else {
        setNotifAllowed(false);
        updateMutation.mutate({ notificationsEnabled: false });
        setNotifBanner("Push notifications paused & saved.");
        return;
      }
    }

    type WebNotificationCtor = {
      new (title: string, options?: { body?: string; icon?: string; silent?: boolean }): unknown;
      requestPermission: () => Promise<string>;
    };
    const webGlobal = globalThis as { Notification?: WebNotificationCtor };
    if (nextState && typeof webGlobal.Notification !== "undefined") {
      try {
        const perm = await webGlobal.Notification.requestPermission();
        if (perm === "granted") {
          setNotifAllowed(true);
          updateMutation.mutate({ notificationsEnabled: true });
          new webGlobal.Notification("DevSamp Coaching", {
            body: "Notifications enabled! You'll get class, test & fee alerts with sound.",
            icon: "/favicon.png",
            silent: false,
          });
          setNotifBanner("Notifications allowed & saved! A test DevSamp alert was sent.");
          return;
        }
        setNotifBanner("Browser permission was declined. Enable it in browser site settings.");
        return;
      } catch {
        // fallback cleanly
      }
    }
    setNotifAllowed(nextState);
    updateMutation.mutate({ notificationsEnabled: nextState });
    setNotifBanner(
      nextState
        ? "Notifications enabled & saved! Class & test alerts will appear with sound."
        : "Push notifications paused & saved.",
    );
  };

  const hasVerifiedEmail =
    Boolean(data?.student.email) && !data!.student.email.endsWith("@pending.devsamp.local");

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScreenHeader
        title="Profile & Settings"
        subtitle="Account, guardian & preferences"
        showBack={false}
        rightElement={
          <AnimatedPressable onPress={startEdit} style={styles.headerEditBtn}>
            <Ionicons name="create-outline" size={16} color={colors.primary} />
            <Text style={styles.headerEditText}>Edit</Text>
          </AnimatedPressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollCtx?.onScroll}
      >
        {isLoading ? (
          <SkeletonCard height={190} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load profile."}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            {/* Signature Gradient Profile Hero Card */}
            <FadeSlideIn>
              <LinearGradient
                colors={["#0B162C", "#122B5C", "#155EEF"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroCard}
              >
                <View style={styles.heroTop}>
                  <View style={styles.heroLogoBox}>
                    <Image
                      source={LOGO_SYMBOL}
                      style={{ width: 28, height: 26 }}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.heroName}>{data.student.fullName}</Text>
                    <Text style={styles.heroSub}>
                      {data.student.rollNumber ?? "Student"} ·{" "}
                      {data.student.batchName ?? "Active Batch"}
                    </Text>
                  </View>
                </View>

                <View style={styles.contactGrid}>
                  <View style={styles.contactChip}>
                    <Ionicons name="call-outline" size={14} color="#93C5FD" />
                    <Text style={styles.contactText} numberOfLines={1}>
                      {data.student.phone ?? "Add phone"}
                    </Text>
                  </View>
                  <AnimatedPressable
                    onPress={() => router.push("/add-email")}
                    containerStyle={{ flex: 1 }}
                    style={styles.contactChip}
                  >
                    <Ionicons
                      name={hasVerifiedEmail ? "mail" : "mail-outline"}
                      size={14}
                      color={hasVerifiedEmail ? "#86EFAC" : "#FDE68A"}
                    />
                    <Text style={styles.contactText} numberOfLines={1}>
                      {hasVerifiedEmail ? data.student.email : "Add Email (OTP)"}
                    </Text>
                  </AnimatedPressable>
                </View>
              </LinearGradient>
            </FadeSlideIn>

            {/* Full Inline Edit Form (All optional except Name) */}
            {editing ? (
              <FadeSlideIn>
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Edit Student &amp; Guardian Details</Text>
                  <Text style={styles.helper}>
                    Email, batch, and guardian details are optional — add or update anytime.
                  </Text>

                  <Text style={styles.fieldLabel}>Full Name *</Text>
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Full name"
                    style={styles.input}
                  />

                  <Text style={styles.fieldLabel}>Phone Number</Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="+91 98765 43210"
                    style={styles.input}
                  />

                  <Text style={styles.fieldLabel}>Batch / Course Group (Optional)</Text>
                  <TextInput
                    value={batchName}
                    onChangeText={setBatchName}
                    placeholder="e.g. CS Foundation — Batch A"
                    style={styles.input}
                  />

                  <Text style={styles.fieldLabel}>Guardian Name (Optional)</Text>
                  <TextInput
                    value={guardianName}
                    onChangeText={setGuardianName}
                    placeholder="Parent / Guardian name"
                    style={styles.input}
                  />

                  <Text style={styles.fieldLabel}>Guardian Phone (Optional)</Text>
                  <TextInput
                    value={guardianPhone}
                    onChangeText={setGuardianPhone}
                    placeholder="Parent mobile number"
                    style={styles.input}
                  />

                  <Text style={styles.fieldLabel}>Relation (Optional)</Text>
                  <TextInput
                    value={guardianRelation}
                    onChangeText={setGuardianRelation}
                    placeholder="e.g. Father / Mother"
                    style={styles.input}
                  />

                  <Text style={styles.fieldLabel}>Preferred Language</Text>
                  <View style={styles.langRow}>
                    {["English", "Hindi", "Hinglish"].map((lang) => (
                      <AnimatedPressable
                        key={lang}
                        onPress={() => setLanguage(lang)}
                        containerStyle={{ flex: 1 }}
                        style={[styles.langPill, language === lang && styles.langActive]}
                      >
                        <Text style={[styles.langText, language === lang && { color: "#FFFFFF" }]}>
                          {lang}
                        </Text>
                      </AnimatedPressable>
                    ))}
                  </View>

                  <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs }}>
                    <AnimatedPressable
                      onPress={() =>
                        updateMutation.mutate({
                          fullName: fullName.trim(),
                          phone: phone.trim(),
                          batchName: batchName.trim(),
                          guardianName: guardianName.trim(),
                          guardianPhone: guardianPhone.trim(),
                          guardianRelation: guardianRelation.trim(),
                          language,
                        })
                      }
                      containerStyle={{ flex: 1 }}
                      style={styles.primaryBtn}
                    >
                      <Text style={styles.primaryBtnText}>
                        {updateMutation.isPending ? "Saving..." : "Save to Database"}
                      </Text>
                    </AnimatedPressable>
                    <AnimatedPressable onPress={() => setEditing(false)} style={styles.cancelBtn}>
                      <Text style={styles.cancelText}>Cancel</Text>
                    </AnimatedPressable>
                  </View>
                </View>
              </FadeSlideIn>
            ) : null}

            {/* Academic & Guardian Summary Card */}
            <FadeSlideIn delay={55}>
              <View style={styles.sectionCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Academic &amp; Guardian Info</Text>
                  <AnimatedPressable onPress={startEdit}>
                    <Text style={styles.editLink}>Update</Text>
                  </AnimatedPressable>
                </View>
                <View style={styles.infoList}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Batch</Text>
                    <Text style={styles.infoVal}>{data.student.batchName || "Not set"}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Email</Text>
                    <Text style={styles.infoVal}>
                      {hasVerifiedEmail ? data.student.email : "Optional — tap Add Email"}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Guardian</Text>
                    <Text style={styles.infoVal}>
                      {data.student.guardianName
                        ? `${data.student.guardianName} (${data.student.guardianRelation || "Guardian"})`
                        : "Optional — not added"}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Guardian Phone</Text>
                    <Text style={styles.infoVal}>
                      {data.student.guardianPhone || "Optional — not added"}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Language</Text>
                    <Text style={styles.infoVal}>{data.student.language}</Text>
                  </View>
                </View>
              </View>
            </FadeSlideIn>

            {/* Push Notification Allow Checkbox + Branded Preview */}
            <FadeSlideIn delay={95}>
              <AnimatedPressable
                onPress={() => void handleToggleNotifications()}
                style={styles.notifCard}
              >
                <View style={styles.notifLeft}>
                  <View style={styles.notifLogoWrap}>
                    <Image
                      source={LOGO_SYMBOL}
                      style={{ width: 22, height: 20 }}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.sectionTitle}>Push Notifications</Text>
                    <Text style={styles.helper}>
                      {notifAllowed
                        ? "Allowed — live classes, tests & fee alerts active"
                        : "Tap checkbox to allow branded DevSamp alerts"}
                    </Text>
                  </View>
                </View>
                <View style={[styles.checkbox, notifAllowed && styles.checkboxChecked]}>
                  {notifAllowed ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
                </View>
              </AnimatedPressable>

              {notifBanner ? (
                <View style={styles.notifPreview}>
                  <Image
                    source={LOGO_SYMBOL}
                    style={{ width: 20, height: 18 }}
                    resizeMode="contain"
                  />
                  <Text style={styles.notifPreviewText}>{notifBanner}</Text>
                </View>
              ) : null}
            </FadeSlideIn>

            {/* Complete Clickable Menu */}
            <FadeSlideIn delay={135}>
              <View style={styles.menuCard}>
                {MENU_ITEMS.map((item, idx) => (
                  <AnimatedPressable
                    key={item.label}
                    onPress={() => {
                      if (item.route === "/login") {
                        clearActiveUser();
                        qc.clear();
                      }
                      router.push(item.route);
                    }}
                    style={[styles.menuRow, idx > 0 && styles.divider]}
                  >
                    <View style={styles.menuLeft}>
                      <View style={styles.menuIconWrap}>
                        <Ionicons name={item.icon} size={18} color={item.tint} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.menuText,
                            item.route === "/login" && { color: colors.error },
                          ]}
                        >
                          {item.label}
                        </Text>
                        <Text style={styles.menuSub}>{item.sub}</Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                  </AnimatedPressable>
                ))}
              </View>
            </FadeSlideIn>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 112 },
  headerEditBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  headerEditText: { fontSize: 12.5, fontWeight: "700", color: colors.primary },
  heroCard: {
    borderRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.lg,
    shadowColor: "#0B162C",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  heroTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  heroLogoBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.95)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroName: { fontSize: 20, fontWeight: "700", color: "#FFFFFF" },
  heroSub: { fontSize: 13, color: "#DBEAFE", marginTop: 2 },
  contactGrid: { flexDirection: "row", gap: spacing.sm },
  contactChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  contactText: { flex: 1, fontSize: 12, fontWeight: "600", color: "#FFFFFF" },
  sectionCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.sm,
    ...cardShadow,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  editLink: { fontSize: 13, fontWeight: "700", color: colors.primary },
  helper: { fontSize: 12.5, color: colors.muted, lineHeight: 18 },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: colors.textSecondary, marginTop: 4 },
  input: {
    minHeight: 46,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.text,
  },
  langRow: { flexDirection: "row", gap: spacing.sm, marginTop: 2 },
  langPill: {
    minHeight: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  langActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  langText: { fontSize: 12.5, fontWeight: "600", color: colors.textSecondary },
  primaryBtn: {
    minHeight: 48,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: colors.onPrimary, fontWeight: "700", fontSize: 14 },
  cancelBtn: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: { color: colors.textSecondary, fontWeight: "600", fontSize: 14 },
  infoList: { gap: 10, marginTop: 4 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  infoKey: { fontSize: 13, color: colors.muted, fontWeight: "500" },
  infoVal: {
    fontSize: 13,
    color: colors.text,
    fontWeight: "600",
    flexShrink: 1,
    textAlign: "right",
  },
  notifCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...cardShadow,
  },
  notifLeft: { flexDirection: "row", alignItems: "center", gap: spacing.md, flex: 1 },
  notifLogoWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  notifPreview: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  notifPreviewText: { flex: 1, fontSize: 12.5, fontWeight: "600", color: colors.navy },
  menuCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: "hidden",
    ...cardShadow,
  },
  menuRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  menuLeft: { flexDirection: "row", alignItems: "center", gap: spacing.md, flex: 1 },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  menuText: { fontSize: 14, fontWeight: "600", color: colors.text },
  menuSub: { fontSize: 11.5, color: colors.muted },
});
