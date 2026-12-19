import React, { useMemo, useState } from "react";
import {
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../../components/Motion";
import { EmptyState, ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import { apiRequest, getActiveCourseId } from "../../lib/api";
import { useTabBarScroll } from "../../lib/tabBarScroll";
import { cardShadow, colors, radius, spacing } from "../../theme/tokens";

interface CourseLearningPayload {
  course: {
    id: string;
    title: string;
    instructorName: string;
    category: string;
    progressPercent: number;
  } | null;
  lessons: Array<{
    id: string;
    chapterTitle: string;
    title: string;
    durationMinutes: number;
    isCompleted: boolean;
    isLocked: boolean;
    createdAt: string;
  }>;
  materials: Array<{
    id: string;
    title: string;
    subjectName: string;
    fileSizeLabel: string;
    externalUrl: string;
  }>;
  assignments: Array<{
    id: string;
    title: string;
    subjectName: string;
    instructions: string;
    dueDateLabel: string;
    status: string;
  }>;
  doubts: Array<{
    id: string;
    chapterName: string;
    question: string;
    status: string;
    teacherReply: string | null;
  }>;
}

type LearningTab = "syllabus" | "materials" | "tasks" | "doubts";

/**
 * Single-Course Learning Hub:
 * Shows ONLY the active course's Syllabus & Videos, Study Materials (PDFs), Assignments, and Doubts.
 */
export default function LearningScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const scrollCtx = useTabBarScroll();
  const activeCourseId = getActiveCourseId();

  const [tab, setTab] = useState<LearningTab>("syllabus");
  const [doubtText, setDoubtText] = useState("");
  const [submissionDraft, setSubmissionDraft] = useState<Record<string, string>>({});

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["student-course-learning", activeCourseId],
    queryFn: () => apiRequest<CourseLearningPayload>("/api/v1/student/course-learning"),
  });

  const submitTask = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) =>
      apiRequest(`/api/v1/student/assignments/${id}/submit`, {
        method: "POST",
        body: JSON.stringify({ submissionText: text }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["student-course-learning"] });
      void qc.invalidateQueries({ queryKey: ["student-home"] });
    },
  });

  const askDoubt = useMutation({
    mutationFn: () =>
      apiRequest("/api/v1/student/doubts", {
        method: "POST",
        body: JSON.stringify({
          courseName: data?.course?.title ?? "Course",
          chapterName: "General",
          question: doubtText.trim(),
        }),
      }),
    onSuccess: () => {
      setDoubtText("");
      void qc.invalidateQueries({ queryKey: ["student-course-learning"] });
    },
  });

  const chapters = useMemo(() => {
    const map = new Map<string, CourseLearningPayload["lessons"]>();
    for (const lesson of data?.lessons ?? []) {
      const list = map.get(lesson.chapterTitle) ?? [];
      list.push(lesson);
      map.set(lesson.chapterTitle, list);
    }
    return Array.from(map.entries());
  }, [data?.lessons]);

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScreenHeader
        title={data?.course?.title ?? "Syllabus & Learning"}
        subtitle={
          data?.course
            ? `${data.course.instructorName} · ${data.course.progressPercent}% completed`
            : "Course syllabus, materials, tasks & doubts"
        }
        showBack={false}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollCtx?.onScroll}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        {/* 4 Single-Course Sub-Tabs */}
        <View style={styles.tabRow}>
          {(
            [
              { id: "syllabus", label: "Syllabus", icon: "play-circle-outline" },
              { id: "materials", label: "Materials", icon: "document-text-outline" },
              { id: "tasks", label: "Tasks", icon: "checkmark-done-outline" },
              { id: "doubts", label: "Doubts", icon: "chatbubble-ellipses-outline" },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <AnimatedPressable
                key={t.id}
                onPress={() => setTab(t.id)}
                containerStyle={{ flex: 1 }}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Ionicons
                  name={t.icon}
                  size={15}
                  color={active ? "#FFFFFF" : colors.textSecondary}
                />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
              </AnimatedPressable>
            );
          })}
        </View>

        {isLoading ? (
          <View style={{ gap: spacing.md }}>
            <SkeletonCard height={120} />
            <SkeletonCard height={120} />
          </View>
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load syllabus."}
            onRetry={() => void refetch()}
          />
        ) : !data.course ? (
          <EmptyState
            title="No active course selected"
            body="Open your enrolled courses or buy a course to view its syllabus."
          />
        ) : tab === "syllabus" ? (
          chapters.length === 0 ? (
            <EmptyState
              title="No lessons published yet"
              body="New video lectures for this course will appear here."
            />
          ) : (
            <View style={{ gap: spacing.lg }}>
              {chapters.map(([chapterName, lessons]) => (
                <View key={chapterName} style={styles.chapterBox}>
                  <Text style={styles.chapterTitle}>{chapterName}</Text>
                  <View style={{ gap: spacing.sm }}>
                    {lessons.map((lesson) => (
                      <AnimatedPressable
                        key={lesson.id}
                        onPress={() => {
                          if (!lesson.isLocked) router.push(`/lessons/${lesson.id}`);
                        }}
                        style={styles.lessonRow}
                      >
                        <View
                          style={[
                            styles.lessonIcon,
                            {
                              backgroundColor: lesson.isCompleted
                                ? colors.successSoft
                                : colors.primarySoft,
                            },
                          ]}
                        >
                          <Ionicons
                            name={
                              lesson.isLocked
                                ? "lock-closed"
                                : lesson.isCompleted
                                  ? "checkmark"
                                  : "play"
                            }
                            size={16}
                            color={
                              lesson.isLocked
                                ? colors.muted
                                : lesson.isCompleted
                                  ? colors.success
                                  : colors.primary
                            }
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.lessonTitle} numberOfLines={2}>
                            {lesson.title}
                          </Text>
                          <Text style={styles.metaText}>
                            {lesson.durationMinutes} min ·{" "}
                            {new Date(lesson.createdAt).toLocaleDateString("en-IN")}
                          </Text>
                        </View>
                        <StatusBadge
                          label={lesson.isCompleted ? "Done" : lesson.isLocked ? "Locked" : "Watch"}
                          tone={lesson.isCompleted ? "success" : "primary"}
                        />
                      </AnimatedPressable>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          )
        ) : tab === "materials" ? (
          <View style={{ gap: spacing.md }}>
            {data.materials.map((m, idx) => (
              <FadeSlideIn key={m.id} delay={idx * 40}>
                <AnimatedPressable
                  onPress={() => void Linking.openURL(m.externalUrl)}
                  style={styles.card}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={styles.lessonTitle}>{m.title}</Text>
                      <Text style={styles.metaText}>
                        {m.subjectName} · {m.fileSizeLabel}
                      </Text>
                    </View>
                    <View style={styles.downloadBadge}>
                      <Ionicons name="download-outline" size={16} color={colors.primary} />
                      <Text style={styles.downloadText}>Open PDF</Text>
                    </View>
                  </View>
                </AnimatedPressable>
              </FadeSlideIn>
            ))}
          </View>
        ) : tab === "tasks" ? (
          <View style={{ gap: spacing.md }}>
            {data.assignments.length === 0 ? (
              <EmptyState
                title="No assignments yet"
                body="Tasks for this course will appear here."
              />
            ) : (
              data.assignments.map((a) => (
                <View key={a.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.lessonTitle}>{a.title}</Text>
                    <StatusBadge
                      label={a.status}
                      tone={a.status === "pending" ? "warning" : "success"}
                    />
                  </View>
                  <Text style={styles.metaText}>{a.dueDateLabel}</Text>
                  <Text style={styles.bodyText}>{a.instructions}</Text>
                  {a.status === "pending" ? (
                    <View style={styles.inlineForm}>
                      <TextInput
                        value={submissionDraft[a.id] ?? ""}
                        onChangeText={(t) =>
                          setSubmissionDraft((prev) => ({ ...prev, [a.id]: t }))
                        }
                        placeholder="Paste solution link or notes..."
                        style={styles.input}
                      />
                      <AnimatedPressable
                        onPress={() => {
                          const text = (submissionDraft[a.id] ?? "").trim();
                          if (text) submitTask.mutate({ id: a.id, text });
                        }}
                        style={styles.submitBtn}
                      >
                        <Text style={styles.submitBtnText}>Submit</Text>
                      </AnimatedPressable>
                    </View>
                  ) : null}
                </View>
              ))
            )}
          </View>
        ) : (
          <View style={{ gap: spacing.md }}>
            <View style={styles.card}>
              <Text style={styles.lessonTitle}>Ask a Doubt</Text>
              <TextInput
                value={doubtText}
                onChangeText={setDoubtText}
                placeholder={`Ask a question about ${data.course.title}...`}
                multiline
                style={[styles.input, { minHeight: 72, textAlignVertical: "top" }]}
              />
              <AnimatedPressable
                onPress={() => {
                  if (doubtText.trim().length >= 3) askDoubt.mutate();
                }}
                style={styles.submitBtn}
              >
                <Text style={styles.submitBtnText}>
                  {askDoubt.isPending ? "Posting..." : "Post Doubt"}
                </Text>
              </AnimatedPressable>
            </View>

            {data.doubts.map((d) => (
              <View key={d.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.metaText}>{d.chapterName}</Text>
                  <StatusBadge
                    label={d.status}
                    tone={d.status === "answered" ? "success" : "warning"}
                  />
                </View>
                <Text style={styles.lessonTitle}>{d.question}</Text>
                {d.teacherReply ? (
                  <Text style={[styles.bodyText, { color: colors.success }]}>
                    Reply: {d.teacherReply}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 110 },
  tabRow: { flexDirection: "row", gap: 6 },
  tabPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingVertical: 9,
    paddingHorizontal: 6,
  },
  tabPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 11.5, fontWeight: "700", color: colors.textSecondary },
  tabTextActive: { color: "#FFFFFF" },
  chapterBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    ...cardShadow,
  },
  chapterTitle: { fontSize: 15, fontWeight: "800", color: colors.text },
  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    padding: 12,
  },
  lessonIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  lessonTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  metaText: { fontSize: 12, color: colors.muted, marginTop: 2 },
  bodyText: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 10,
    ...cardShadow,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  downloadBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  downloadText: { fontSize: 11.5, fontWeight: "700", color: colors.primary },
  inlineForm: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.text,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: "center",
  },
  submitBtnText: { color: "#FFFFFF", fontSize: 12.5, fontWeight: "700" },
});
