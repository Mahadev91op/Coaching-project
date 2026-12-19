import React from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import { apiRequest } from "../../lib/api";
import { colors, radius, spacing } from "../../theme/tokens";

interface LessonDetailPayload {
  lesson: {
    id: string;
    courseId: string;
    subjectName: string;
    chapterTitle: string;
    title: string;
    durationMinutes: number;
    videoUrl: string | null;
    notesSummary: string;
    isCompleted: boolean;
  };
  materials: Array<{
    id: string;
    title: string;
    fileType: string;
    fileSizeLabel: string;
    externalUrl: string;
  }>;
}

/**
 * 29–33. Lesson Details, Recorded Video Player, Notes & Related Materials.
 */
export default function LessonDetailScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const qc = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-lesson", lessonId],
    queryFn: () => apiRequest<LessonDetailPayload>(`/api/v1/student/lessons/${lessonId}`),
    enabled: Boolean(lessonId),
  });

  const completeMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/api/v1/student/lessons/${lessonId}/complete`, { method: "POST" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["student-lesson", lessonId] });
      void qc.invalidateQueries({ queryKey: ["student-courses"] });
      void qc.invalidateQueries({ queryKey: ["student-home"] });
      if (data?.lesson.courseId) {
        void qc.invalidateQueries({ queryKey: ["student-course", data.lesson.courseId] });
      }
    },
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader
        title={data?.lesson.title ?? "Lesson"}
        subtitle={data?.lesson.chapterTitle}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={220} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load lesson."}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <FadeSlideIn>
              <View style={styles.playerBox}>
                <Ionicons name="play-circle" size={56} color="#FFFFFF" />
                <Text style={styles.playerTitle}>Recorded Lesson (YouTube Unlisted)</Text>
                <Text style={styles.playerMeta}>{data.lesson.durationMinutes} min HD video</Text>
                <AnimatedPressable
                  onPress={() => {
                    if (data.lesson.videoUrl) {
                      void Linking.openURL(data.lesson.videoUrl);
                    }
                  }}
                  style={styles.watchBtn}
                >
                  <Text style={styles.watchBtnText}>Open video lesson</Text>
                </AnimatedPressable>
                <Text style={styles.disclaimer}>
                  Note: YouTube Unlisted links do not provide DRM protection against sharing.
                </Text>
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={60}>
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <StatusBadge label={data.lesson.subjectName} tone="primary" />
                  <StatusBadge
                    label={data.lesson.isCompleted ? "Completed" : "In progress"}
                    tone={data.lesson.isCompleted ? "success" : "warning"}
                  />
                </View>
                <Text style={styles.title}>{data.lesson.title}</Text>
                <Text style={styles.body}>{data.lesson.notesSummary}</Text>

                {!data.lesson.isCompleted ? (
                  <AnimatedPressable
                    onPress={() => completeMutation.mutate()}
                    disabled={completeMutation.isPending}
                    style={styles.completeBtn}
                  >
                    <Text style={styles.completeBtnText}>
                      {completeMutation.isPending
                        ? "Saving progress..."
                        : "✓ Mark lesson complete"}
                    </Text>
                  </AnimatedPressable>
                ) : null}
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={110}>
              <Text style={styles.sectionTitle}>Related materials</Text>
              <View style={{ gap: spacing.sm }}>
                {data.materials.map((mat) => (
                  <AnimatedPressable
                    key={mat.id}
                    onPress={() => void Linking.openURL(mat.externalUrl)}
                    style={styles.matRow}
                  >
                    <Ionicons name="document-text-outline" size={22} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.matTitle}>{mat.title}</Text>
                      <Text style={styles.playerMeta}>
                        {mat.fileType} · {mat.fileSizeLabel}
                      </Text>
                    </View>
                    <Text style={styles.openLink}>Open</Text>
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
  playerBox: {
    backgroundColor: "#0F172A",
    borderRadius: radius.lg,
    padding: spacing.xxl,
    alignItems: "center",
    gap: spacing.sm,
  },
  playerTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  playerMeta: { color: "#94A3B8", fontSize: 12 },
  watchBtn: {
    marginTop: spacing.xs,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  watchBtnText: { color: "#FFFFFF", fontWeight: "600", fontSize: 14 },
  disclaimer: { color: "#94A3B8", fontSize: 11, textAlign: "center", marginTop: spacing.xs },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 18, fontWeight: "700", color: colors.text },
  body: { fontSize: 14, color: colors.muted, lineHeight: 21 },
  completeBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.success,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: "center",
  },
  completeBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  matRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  matTitle: { fontSize: 14, fontWeight: "600", color: colors.text },
  openLink: { fontSize: 13, fontWeight: "700", color: colors.primary },
});
