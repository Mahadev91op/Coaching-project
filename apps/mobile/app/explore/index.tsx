import React, { useState } from "react";
import { Image, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../../components/Motion";
import { ErrorState, StatusBadge } from "../../components/UI";
import { apiRequest, getActiveUserId, setActiveCourseId } from "../../lib/api";
import { cardShadow, colors, radius, spacing } from "../../theme/tokens";
import LOGO_HORIZONTAL from "../../assets/brand/logo-horizontal.png";

interface ExploreCourse {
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
}

/**
 * Public Courses Marketplace (no login required to browse).
 * Displays all live courses from Neon PostgreSQL with category filters and pricing.
 */
export default function ExploreCoursesScreen() {
  const router = useRouter();
  const isLoggedIn = Boolean(getActiveUserId());
  const [selectedCategory, setSelectedCategory] = useState<string>("All Courses");
  const [openingDashboard, setOpeningDashboard] = useState(false);
  const [buyCourseNotice, setBuyCourseNotice] = useState(false);

  const handleOpenDashboard = async () => {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setOpeningDashboard(true);
    setBuyCourseNotice(false);
    try {
      const enrolled = await apiRequest<Array<{ courseId: string }>>("/api/v1/student/enrollments");
      if (enrolled.length === 0) {
        setBuyCourseNotice(true);
        return;
      }
      if (enrolled.length === 1 && enrolled[0]) {
        setActiveCourseId(enrolled[0].courseId);
        router.push("/(tabs)");
        return;
      }
      // 2+ courses: show all enrolled course cards to pick from!
      router.push("/select-course");
    } catch {
      router.push("/select-course");
    } finally {
      setOpeningDashboard(false);
    }
  };

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["explore-courses"],
    queryFn: () => apiRequest<ExploreCourse[]>("/api/v1/explore/courses"),
  });

  const courses = data ?? [];
  const categories = ["All Courses", ...Array.from(new Set(courses.map((c) => c.category)))];
  const filtered = courses.filter((c) =>
    selectedCategory === "All Courses" || selectedCategory === "All"
      ? true
      : c.category === selectedCategory,
  );

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      {/* Branded Top Bar */}
      <View style={styles.header}>
        <Image
          source={LOGO_HORIZONTAL}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="DevSamp"
        />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {isLoggedIn ? (
            <AnimatedPressable
              onPress={() => router.push("/account-profile")}
              accessibilityLabel="Account Profile"
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: "#EFF6FF",
                borderWidth: 1,
                borderColor: "#BFDBFE",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="person" size={18} color="#2563EB" />
            </AnimatedPressable>
          ) : null}
          <AnimatedPressable
            onPress={() => void handleOpenDashboard()}
            disabled={openingDashboard}
            style={styles.authBtn}
          >
            <Ionicons
              name={isLoggedIn ? "grid-outline" : "person-outline"}
              size={15}
              color={colors.primary}
            />
            <Text style={styles.authBtnText}>
              {openingDashboard ? "Loading..." : isLoggedIn ? "Dashboard" : "Sign in"}
            </Text>
          </AnimatedPressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        {buyCourseNotice ? (
          <FadeSlideIn delay={0}>
            <LinearGradient
              colors={["#1D4ED8", "#2563EB", "#0EA5E9"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: radius.xl,
                padding: spacing.lg,
                gap: 10,
                ...cardShadow,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ionicons name="lock-closed-outline" size={18} color="#FDE68A" />
                  <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "800" }}>
                    First of all buy a course
                  </Text>
                </View>
                <AnimatedPressable onPress={() => setBuyCourseNotice(false)}>
                  <Ionicons name="close" size={18} color="#DBEAFE" />
                </AnimatedPressable>
              </View>
              <Text style={{ color: "#EFF6FF", fontSize: 13, lineHeight: 19 }}>
                You haven&apos;t purchased any course yet. Pick a batch below to unlock your
                dashboard, or manage your account profile first.
              </Text>
              <View style={{ flexDirection: "row", gap: 10, marginTop: 2 }}>
                <AnimatedPressable
                  onPress={() => setBuyCourseNotice(false)}
                  style={{
                    flex: 1,
                    backgroundColor: "#FFFFFF",
                    borderRadius: radius.md,
                    paddingVertical: 10,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ color: "#1D4ED8", fontSize: 12, fontWeight: "800" }}>
                    Browse Courses
                  </Text>
                </AnimatedPressable>
                <AnimatedPressable
                  onPress={() => router.push("/account-profile")}
                  style={{
                    flex: 1,
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.45)",
                    backgroundColor: "rgba(255,255,255,0.14)",
                    borderRadius: radius.md,
                    paddingVertical: 10,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                    Open Profile
                  </Text>
                </AnimatedPressable>
              </View>
            </LinearGradient>
          </FadeSlideIn>
        ) : null}
        {/* Hero Banner */}
        <FadeSlideIn delay={0}>
          <LinearGradient
            colors={["#0B162C", "#122B5C", "#155EEF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles" size={12} color="#FFFFFF" />
              <Text style={styles.heroBadgeText}>Explore Programs</Text>
            </View>
            <Text style={styles.heroTitle}>Level up your skills with structured batches</Text>
            <Text style={styles.heroSub}>
              Browse courses freely. Enroll anytime with instant access to videos, notes, live
              classes & tests.
            </Text>
          </LinearGradient>
        </FadeSlideIn>

        {/* Category Filter Pills */}
        {categories.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catRow}
          >
            {categories.map((cat) => (
              <AnimatedPressable
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.catPill, selectedCategory === cat && styles.catPillActive]}
              >
                <Text style={[styles.catText, selectedCategory === cat && styles.catTextActive]}>
                  {cat}
                </Text>
              </AnimatedPressable>
            ))}
          </ScrollView>
        ) : null}

        {isLoading ? (
          <View style={{ gap: spacing.lg }}>
            <SkeletonCard height={190} />
            <SkeletonCard height={190} />
          </View>
        ) : isError ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Could not load courses."}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={{ gap: spacing.lg }}>
            {filtered.map((course, idx) => {
              const discountPct =
                course.originalPriceInr > course.priceInr
                  ? Math.round(
                      ((course.originalPriceInr - course.priceInr) / course.originalPriceInr) * 100,
                    )
                  : 0;

              return (
                <FadeSlideIn key={course.id} delay={idx * 55}>
                  <AnimatedPressable
                    onPress={() => router.push(`/explore/${course.id}`)}
                    style={styles.card}
                  >
                    {/* Crisp Cover Image with Overlay Tags */}
                    <View style={[styles.coverWrap, { backgroundColor: course.accentColor }]}>
                      {course.thumbnailUrl ? (
                        <Image
                          source={{ uri: course.thumbnailUrl }}
                          style={styles.coverImg}
                          resizeMode="cover"
                        />
                      ) : null}
                      <LinearGradient
                        colors={["rgba(11,22,44,0.12)", "rgba(11,22,44,0.62)"]}
                        style={styles.coverScrim}
                      />
                      <View style={styles.coverBadges}>
                        <View style={styles.catOverlayBadge}>
                          <Text style={styles.catOverlayText}>{course.category}</Text>
                        </View>
                        {course.isEnrolled ? (
                          <StatusBadge label="Enrolled" tone="success" />
                        ) : discountPct > 0 ? (
                          <View style={styles.discountBadge}>
                            <Text style={styles.discountText}>{discountPct}% OFF</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                    <View style={styles.cardBody}>
                      <Text style={styles.title}>{course.title}</Text>
                      <Text style={styles.instructor}>{course.instructorName}</Text>
                      <Text style={styles.desc} numberOfLines={2}>
                        {course.description}
                      </Text>

                      <View style={styles.metaRow}>
                        <View style={styles.metaItem}>
                          <Ionicons name="star" size={14} color="#F59E0B" />
                          <Text style={styles.metaText}>{course.rating}</Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Ionicons name="people-outline" size={14} color={colors.muted} />
                          <Text style={styles.metaText}>
                            {course.studentsCount.toLocaleString("en-IN")} students
                          </Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Ionicons name="play-circle-outline" size={14} color={colors.muted} />
                          <Text style={styles.metaText}>{course.totalLessons} lessons</Text>
                        </View>
                      </View>

                      <View style={styles.footerRow}>
                        <View style={styles.priceRow}>
                          <Text style={styles.price}>
                            ₹{course.priceInr.toLocaleString("en-IN")}
                          </Text>
                          {course.originalPriceInr > course.priceInr ? (
                            <Text style={styles.origPrice}>
                              ₹{course.originalPriceInr.toLocaleString("en-IN")}
                            </Text>
                          ) : null}
                        </View>

                        <View style={styles.ctaPill}>
                          <Text style={styles.ctaText}>
                            {course.isEnrolled ? "Open" : "View course"}
                          </Text>
                          <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                        </View>
                      </View>
                    </View>
                  </AnimatedPressable>
                </FadeSlideIn>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    ...cardShadow,
  },
  logo: { width: 142, height: 32 },
  authBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  authBtnText: { fontSize: 13, fontWeight: "700", color: colors.primary },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 48 },
  hero: {
    borderRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.sm,
    shadowColor: "#0B162C",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  heroBadgeText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  heroTitle: { fontSize: 21, fontWeight: "700", color: "#FFFFFF", lineHeight: 28 },
  heroSub: { fontSize: 13.5, color: "rgba(255,255,255,0.82)", lineHeight: 20 },
  catRow: { gap: spacing.sm, paddingVertical: 2 },
  catPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catPillActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  catText: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },
  catTextActive: { color: "#FFFFFF" },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: "hidden",
    ...cardShadow,
  },
  coverWrap: {
    width: "100%",
    height: 170,
    position: "relative",
    overflow: "hidden",
  },
  coverImg: {
    width: "100%",
    height: "100%",
  },
  coverScrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  coverBadges: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  catOverlayBadge: {
    backgroundColor: "rgba(255,255,255,0.94)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  catOverlayText: { fontSize: 11, fontWeight: "700", color: colors.navy },
  discountBadge: {
    backgroundColor: "#DC6803",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  discountText: { fontSize: 11, fontWeight: "700", color: "#FFFFFF" },
  cardBody: { padding: spacing.xl, gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 18, fontWeight: "700", color: colors.text, letterSpacing: -0.2 },
  instructor: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },
  desc: { fontSize: 13.5, color: colors.muted, lineHeight: 19 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginTop: 2 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, color: colors.muted, fontWeight: "500" },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  price: { fontSize: 21, fontWeight: "700", color: colors.text },
  origPrice: {
    fontSize: 13,
    color: colors.muted,
    textDecorationLine: "line-through",
  },
  ctaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  ctaText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
