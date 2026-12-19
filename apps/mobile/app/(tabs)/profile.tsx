import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import { apiRequest } from "../../lib/api";
import { colors, radius, spacing } from "../../theme/tokens";

interface ProfilePayload {
  tenant: { name: string; joinCode: string };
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
  };
}

/**
 * 101–114. Student Profile, Edit Profile, Guardian Info, Settings & Support.
 */
export default function ProfileScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-profile"],
    queryFn: () => apiRequest<ProfilePayload>("/api/v1/student/profile"),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { fullName?: string; phone?: string }) =>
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
    setFullName(data?.student.fullName ?? "");
    setPhone(data?.student.phone ?? "");
    setEditing(true);
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScreenHeader title="Profile" subtitle={data?.tenant.name ?? "Account"} showBack={false} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={160} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load profile."}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <FadeSlideIn>
              <View style={styles.profileCard}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {data.student.fullName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.name}>{data.student.fullName}</Text>
                  <Text style={styles.meta}>{data.student.email}</Text>
                  <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                    <StatusBadge label={data.student.rollNumber ?? "Student"} tone="primary" />
                    <StatusBadge label={data.tenant.joinCode} tone="neutral" />
                  </View>
                </View>
                <AnimatedPressable onPress={startEdit} style={styles.editBtn}>
                  <Text style={styles.editBtnText}>Edit</Text>
                </AnimatedPressable>
              </View>
            </FadeSlideIn>

            {editing ? (
              <FadeSlideIn>
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Edit profile (saves to Neon DB)</Text>
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Full name"
                    style={styles.input}
                  />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="Phone"
                    style={styles.input}
                  />
                  <View style={{ flexDirection: "row", gap: spacing.sm }}>
                    <AnimatedPressable
                      onPress={() => updateMutation.mutate({ fullName, phone })}
                      style={[styles.primaryBtn, { flex: 1 }]}
                    >
                      <Text style={styles.primaryBtnText}>
                        {updateMutation.isPending ? "Saving..." : "Save changes"}
                      </Text>
                    </AnimatedPressable>
                    <AnimatedPressable
                      onPress={() => setEditing(false)}
                      style={styles.cancelBtn}
                    >
                      <Text style={styles.cancelText}>Cancel</Text>
                    </AnimatedPressable>
                  </View>
                </View>
              </FadeSlideIn>
            ) : null}

            <FadeSlideIn delay={70}>
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Academic & Guardian Details</Text>
                <Text style={styles.infoRow}>Batch: {data.student.batchName ?? "—"}</Text>
                <Text style={styles.infoRow}>Phone: {data.student.phone ?? "—"}</Text>
                <Text style={styles.infoRow}>
                  Guardian: {data.student.guardianName ?? "—"} (
                  {data.student.guardianRelation ?? "Parent"})
                </Text>
                <Text style={styles.infoRow}>Guardian Phone: {data.student.guardianPhone ?? "—"}</Text>
                <Text style={styles.infoRow}>Language: {data.student.language}</Text>
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={120}>
              <View style={styles.menuCard}>
                {[
                  { label: "🏆 Performance & Certificates", route: "/performance" as const },
                  { label: "💳 Fees & Payment History", route: "/fees" as const },
                  { label: "📅 Attendance Overview", route: "/attendance" as const },
                  { label: "🕒 Class Timetable", route: "/timetable" as const },
                  { label: "🛟 Help & Support Tickets", route: "/support" as const },
                  { label: "🔔 Notification Center", route: "/notifications" as const },
                  { label: "↩ Switch Institute Code", route: "/join-institute" as const },
                ].map((item, idx) => (
                  <AnimatedPressable
                    key={item.label}
                    onPress={() => router.push(item.route)}
                    style={[styles.menuRow, idx > 0 && styles.divider]}
                  >
                    <Text style={styles.menuText}>{item.label}</Text>
                    <Text style={styles.chevron}>›</Text>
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
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 40 },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 22, fontWeight: "700", color: colors.primary },
  name: { fontSize: 18, fontWeight: "700", color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
  editBtn: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  editBtnText: { fontSize: 13, fontWeight: "600", color: colors.text },
  sectionCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.text, marginBottom: 4 },
  infoRow: { fontSize: 14, color: colors.muted },
  input: {
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.text,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radius.md,
    alignItems: "center",
  },
  primaryBtnText: { color: colors.onPrimary, fontWeight: "600", fontSize: 14 },
  cancelBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  cancelText: { color: colors.text, fontWeight: "600", fontSize: 14 },
  menuCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing.lg,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  menuText: { fontSize: 14, fontWeight: "600", color: colors.text },
  chevron: { fontSize: 20, color: colors.muted },
});
