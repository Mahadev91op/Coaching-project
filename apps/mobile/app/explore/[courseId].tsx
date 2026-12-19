import React, { useState } from "react";
import { Image, Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import {
  apiRequest,
  getActiveUserId,
  setActiveCourseId,
  setPendingPurchaseCourseId,
} from "../../lib/api";
import { cardShadow, colors, radius, spacing } from "../../theme/tokens";

interface ExploreDetailPayload {
  course: {
    id: string;
    title: string;
    instructorName: string;
    category: string;
    description: string;
    priceInr: number;
    originalPriceInr: number;
    thumbnailUrl: string | null;
    rating: string;
    studentsCount: number;
    totalLessons: number;
    accentColor: string;
    isEnrolled: boolean;
  };
  lessons: Array<{
    id: string;
    chapterTitle: string;
    title: string;
    durationMinutes: number;
    isLocked: boolean;
  }>;
}

const PAYMENT_METHODS = [
  { id: "UPI (Razorpay Test)", label: "UPI / GPay / PhonePe", icon: "phone-portrait-outline" as const },
  { id: "Card (Razorpay Test)", label: "Debit / Credit Card", icon: "card-outline" as const },
  { id: "NetBanking (Razorpay Test)", label: "NetBanking", icon: "business-outline" as const },
];

/**
 * Course Detail + Public Syllabus Preview + Razorpay Demo Checkout Flow.
 * - Unauthenticated Buy Now saves pending course & routes to /login.
 * - After purchase succeeds, records real enrollment in Neon DB & redirects to Home!
 */
export default function ExploreCourseDetailScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]!.id);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["explore-course", courseId],
    queryFn: () => apiRequest<ExploreDetailPayload>(`/api/v1/explore/courses/${courseId}`),
    enabled: Boolean(courseId),
  });

  const buyMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ enrollment: { razorpayPaymentId: string }; alreadyEnrolled: boolean }>(
        "/api/v1/enrollments/purchase",
        {
          method: "POST",
          body: JSON.stringify({ courseId, paymentMethod }),
        },
      ),
    onSuccess: (res) => {
      if (courseId) setActiveCourseId(courseId);
      setSuccessMsg(`Payment successful! ID: ${res.enrollment.razorpayPaymentId}`);
      void qc.invalidateQueries({ queryKey: ["explore-courses"] });
      void qc.invalidateQueries({ queryKey: ["student-enrollments"] });
      void qc.invalidateQueries({ queryKey: ["student-home"] });

      setTimeout(() => {
        setCheckoutOpen(false);
        setSuccessMsg(null);
        router.replace("/(tabs)");
      }, 1200);
    },
  });

  const handleBuyClick = () => {
    if (!data) return;
    if (data.course.isEnrolled) {
      setActiveCourseId(data.course.id);
      router.replace("/(tabs)");
      return;
    }

    if (!getActiveUserId()) {
      setPendingPurchaseCourseId(data.course.id);
      router.push("/login");
      return;
    }

    setCheckoutOpen(true);
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader
        title="Course Details"
        subtitle={data?.course.category ?? "Program preview"}
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <SkeletonCard height={220} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load course."}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <FadeSlideIn>
              <View style={[styles.heroWrap, { backgroundColor: data.course.accentColor }]}>
                {data.course.thumbnailUrl ? (
                  <Image
                    source={{ uri: data.course.thumbnailUrl }}
                    style={styles.heroImg}
                    resizeMode="cover"
                  />
                ) : null}
                <LinearGradient
                  colors={["rgba(11,22,44,0.28)", "rgba(11,22,44,0.92)"]}
                  style={styles.heroOverlay}
                >
                  <StatusBadge
                    label={
                      data.course.isEnrolled ? "ENROLLED" : data.course.category.toUpperCase()
                    }
                    tone={data.course.isEnrolled ? "success" : "primary"}
                  />
                  <Text style={styles.heroTitle}>{data.course.title}</Text>
                  <Text style={styles.heroSub}>{data.course.instructorName}</Text>
                  <View style={styles.heroStats}>
                    <Text style={styles.heroStat}>★ {data.course.rating} rating</Text>
                    <Text style={styles.heroStat}>
                      {data.course.studentsCount.toLocaleString("en-IN")} learners
                    </Text>
                    <Text style={styles.heroStat}>{data.lessons.length} lessons</Text>
                  </View>
                </LinearGradient>
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={55}>
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>About this course</Text>
                <Text style={styles.body}>{data.course.description}</Text>
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={95}>
              <Text style={styles.sectionTitle}>Curriculum & Syllabus</Text>
              <View style={styles.listCard}>
                {data.lessons.map((lesson, idx) => (
                  <View key={lesson.id} style={[styles.lessonRow, idx > 0 && styles.divider]}>
                    <View style={styles.lessonNum}>
                      <Text style={styles.lessonNumText}>{idx + 1}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.meta}>{lesson.chapterTitle}</Text>
                      <Text style={styles.lessonTitle}>{lesson.title}</Text>
                    </View>
                    <Text style={styles.meta}>{lesson.durationMinutes}m</Text>
                  </View>
                ))}
              </View>
            </FadeSlideIn>
          </>
        )}
      </ScrollView>

      {/* Sticky Bottom Checkout Bar */}
      {data ? (
        <View style={styles.stickyBar}>
          <View>
            <Text style={styles.priceLabel}>
              {data.course.isEnrolled ? "Already purchased" : "One-time fee"}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
              <Text style={styles.price}>₹{data.course.priceInr.toLocaleString("en-IN")}</Text>
              {!data.course.isEnrolled && data.course.originalPriceInr > data.course.priceInr ? (
                <Text style={styles.origPrice}>
                  ₹{data.course.originalPriceInr.toLocaleString("en-IN")}
                </Text>
              ) : null}
            </View>
          </View>

          <AnimatedPressable onPress={handleBuyClick} style={styles.buyBtn}>
            <Text style={styles.buyText}>
              {data.course.isEnrolled ? "Go to Dashboard" : "Buy now"}
            </Text>
            <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
          </AnimatedPressable>
        </View>
      ) : null}

      {/* Razorpay Demo Test Checkout Modal */}
      <Modal
        visible={checkoutOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCheckoutOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Ionicons name="shield-checkmark" size={22} color={colors.primary} />
                <View>
                  <Text style={styles.modalTitle}>Razorpay Test Checkout</Text>
                  <Text style={styles.meta}>Key: rzp_test_placeholder (Demo Mode)</Text>
                </View>
              </View>
              <AnimatedPressable onPress={() => setCheckoutOpen(false)}>
                <Ionicons name="close" size={22} color={colors.muted} />
              </AnimatedPressable>
            </View>

            <View style={styles.summaryBox}>
              <Text style={styles.lessonTitle} numberOfLines={1}>
                {data?.course.title}
              </Text>
              <Text style={styles.price}>
                ₹{data?.course.priceInr.toLocaleString("en-IN")}
              </Text>
            </View>

            {successMsg ? (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle" size={44} color={colors.success} />
                <Text style={styles.successTitle}>Enrollment Confirmed!</Text>
                <Text style={styles.meta}>{successMsg}</Text>
                <Text style={styles.meta}>Redirecting to your dashboard...</Text>
              </View>
            ) : (
              <>
                <Text style={styles.meta}>Select test payment method</Text>
                <View style={{ gap: spacing.sm }}>
                  {PAYMENT_METHODS.map((pm) => {
                    const active = paymentMethod === pm.id;
                    return (
                      <AnimatedPressable
                        key={pm.id}
                        onPress={() => setPaymentMethod(pm.id)}
                        style={[styles.pmRow, active && styles.pmActive]}
                      >
                        <Ionicons
                          name={pm.icon}
                          size={18}
                          color={active ? colors.primary : colors.muted}
                        />
                        <Text style={[styles.pmText, active && { color: colors.primary }]}>
                          {pm.label}
                        </Text>
                        {active ? (
                          <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                        ) : null}
                      </AnimatedPressable>
                    );
                  })}
                </View>

                <AnimatedPressable
                  onPress={() => buyMutation.mutate()}
                  disabled={buyMutation.isPending}
                  style={styles.payNowBtn}
                >
                  <Text style={styles.buyText}>
                    {buyMutation.isPending
                      ? "Processing demo payment..."
                      : `Pay ₹${data?.course.priceInr.toLocaleString("en-IN")} (Test)`}
                  </Text>
                </AnimatedPressable>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 120 },
  heroWrap: {
    borderRadius: radius.xxl,
    overflow: "hidden",
    minHeight: 230,
    position: "relative",
    justifyContent: "flex-end",
  },
  heroImg: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  heroOverlay: {
    padding: spacing.xl,
    paddingTop: 56,
    gap: spacing.sm,
  },
  heroTitle: { fontSize: 22, fontWeight: "700", color: "#FFFFFF", lineHeight: 29 },
  heroSub: { fontSize: 14, color: "rgba(255,255,255,0.85)", fontWeight: "500" },
  heroStats: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginTop: 4 },
  heroStat: { fontSize: 12.5, color: "#DBEAFE", fontWeight: "600" },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.sm,
    ...cardShadow,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  body: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  listCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: "hidden",
    ...cardShadow,
  },
  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  lessonNum: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  lessonNumText: { fontSize: 13, fontWeight: "700", color: colors.primary },
  lessonTitle: { fontSize: 14.5, fontWeight: "600", color: colors.text },
  meta: { fontSize: 12, color: colors.muted },
  stickyBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...cardShadow,
  },
  priceLabel: { fontSize: 11.5, color: colors.muted, fontWeight: "500" },
  price: { fontSize: 21, fontWeight: "700", color: colors.text },
  origPrice: { fontSize: 13, color: colors.muted, textDecorationLine: "line-through" },
  buyBtn: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 22,
    borderRadius: radius.md,
  },
  buyText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(11, 22, 44, 0.55)",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  modalSheet: {
    width: "100%",
    maxWidth: 460,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  summaryBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pmRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.canvas,
  },
  pmActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pmText: { flex: 1, fontSize: 14, fontWeight: "600", color: colors.text },
  payNowBtn: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  successBox: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xl },
  successTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
});
