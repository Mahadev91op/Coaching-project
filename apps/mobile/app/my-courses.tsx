import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { EmptyState, ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest, setActiveCourseId } from "../lib/api";
import { cardShadow, colors, radius, spacing } from "../theme/tokens";

interface EnrollmentItem {
  enrollmentId: string;
  courseId: string;
  title: string;
  instructorName: string;
  category: string;
  amountInr: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  paymentMethod: string;
  enrolledAt: string;
}

/**
 * Profile -> My Enrolled Courses & Purchase History.
 * Shows exact purchase date, amount paid, and Razorpay demo receipt ID.
 */
export default function MyCoursesScreen() {
  const router = useRouter();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-enrollments"],
    queryFn: () => apiRequest<EnrollmentItem[]>("/api/v1/student/enrollments"),
  });

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader
        title="My Courses"
        subtitle="Purchased batches & receipts"
        rightElement={
          <AnimatedPressable onPress={() => router.push("/explore")} style={styles.addBtn}>
            <Ionicons name="add" size={16} color={colors.primary} />
            <Text style={styles.addText}>Browse</Text>
          </AnimatedPressable>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={140} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Could not load enrollments."}
            onRetry={() => void refetch()}
          />
        ) : data.length === 0 ? (
          <EmptyState
            title="No courses purchased yet"
            body="Explore courses and enroll to start learning."
          />
        ) : (
          <View style={{ gap: spacing.lg }}>
            {data.map((item, idx) => (
              <FadeSlideIn key={item.enrollmentId} delay={idx * 55}>
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <StatusBadge label="ACTIVE" tone="success" />
                    <Text style={styles.meta}>Enrolled {formatDate(item.enrolledAt)}</Text>
                  </View>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.meta}>{item.instructorName}</Text>

                  <View style={styles.receiptBox}>
                    <Text style={styles.receiptText}>
                      Paid ₹{item.amountInr.toLocaleString("en-IN")} · {item.paymentMethod}
                    </Text>
                    <Text style={styles.meta}>Payment ID: {item.razorpayPaymentId}</Text>
                    <Text style={styles.meta}>Order ID: {item.razorpayOrderId}</Text>
                  </View>

                  <AnimatedPressable
                    onPress={() => {
                      setActiveCourseId(item.courseId);
                      router.replace("/(tabs)");
                    }}
                    style={styles.openBtn}
                  >
                    <Text style={styles.openText}>Open course dashboard</Text>
                    <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                  </AnimatedPressable>
                </View>
              </FadeSlideIn>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 40 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  addText: { fontSize: 12, fontWeight: "700", color: colors.primary },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.sm,
    ...cardShadow,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  meta: { fontSize: 12, color: colors.muted },
  receiptBox: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
    marginTop: 4,
  },
  receiptText: { fontSize: 12.5, fontWeight: "700", color: colors.textSecondary },
  openBtn: {
    marginTop: 4,
    minHeight: 46,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  openText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
});
