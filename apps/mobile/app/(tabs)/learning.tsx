import React, { useMemo, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import InAppMediaViewer from "../../components/InAppMediaViewer";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../../components/Motion";
import { EmptyState, ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import { apiRequest, getActiveCourseId } from "../../lib/api";
import { useTabBarScroll } from "../../lib/tabBarScroll";
import { cardShadow, colors, radius, spacing } from "../../theme/tokens";

interface LessonItem {
  id: string;
  subjectName: string;
  chapterTitle: string;
  title: string;
  durationMinutes: number;
  videoUrl: string | null;
  notesSummary: string;
  isCompleted: boolean;
  isLocked: boolean;
  createdAt: string;
}

interface MaterialItem {
  id: string;
  title: string;
  subjectName: string;
  chapterTitle: string | null;
  fileType?: string;
  fileSizeLabel: string;
  externalUrl: string;
  allowDownload: boolean;
  blockScreenshots: boolean;
}

interface CourseLearningPayload {
  course: {
    id: string;
    title: string;
    instructorName: string;
    category: string;
    progressPercent: number;
  } | null;
  lessons: LessonItem[];
  materials: MaterialItem[];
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

export default function LearningScreen() {
  const qc = useQueryClient();
  const scrollCtx = useTabBarScroll();
  const activeCourseId = getActiveCourseId();

  const [tab, setTab] = useState<LearningTab>("syllabus");
  // Direct Chapter Syllabus Flow: Chapters -> In-App Player + Multi-Video Tabs + Related Materials
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [fullscreenVideo, setFullscreenVideo] = useState(false);

  // Materials Flow: Subjects -> Chapters -> In-App Universal Reader
  const [matSubject, setMatSubject] = useState<string | null>(null);
  const [matChapter, setMatChapter] = useState<string | null>(null);
  const [viewerMaterial, setViewerMaterial] = useState<MaterialItem | null>(null);

  const [doubtText, setDoubtText] = useState("");
  const [submissionDraft, setSubmissionDraft] = useState<Record<string, string>>({});

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["student-course-learning", activeCourseId],
    queryFn: () => apiRequest<CourseLearningPayload>("/api/v1/student/course-learning"),
  });

  const completeMutation = useMutation({
    mutationFn: (lessonId: string) =>
      apiRequest(`/api/v1/student/lessons/${lessonId}/complete`, { method: "POST" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["student-course-learning"] });
      void qc.invalidateQueries({ queryKey: ["student-home"] });
    },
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
          chapterName: selectedChapter || "General",
          question: doubtText.trim(),
        }),
      }),
    onSuccess: () => {
      setDoubtText("");
      void qc.invalidateQueries({ queryKey: ["student-course-learning"] });
    },
  });

  // Syllabus directly lists Chapters (with Others at the end only if present)
  const syllabusChapters = useMemo(() => {
    const map = new Map<string, LessonItem[]>();
    for (const l of data?.lessons ?? []) {
      const ch = l.chapterTitle?.trim() || "Others";
      const list = map.get(ch) ?? [];
      list.push(l);
      map.set(ch, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "Others") return 1;
      if (b === "Others") return -1;
      return 0;
    });
  }, [data?.lessons]);

  const chapterLessons = useMemo(() => {
    if (!selectedChapter) return [];
    return syllabusChapters.find(([c]) => c === selectedChapter)?.[1] ?? [];
  }, [selectedChapter, syllabusChapters]);

  const activeLesson = useMemo(() => {
    if (chapterLessons.length === 0) return null;
    return chapterLessons.find((l) => l.id === activeLessonId) ?? chapterLessons[0] ?? null;
  }, [chapterLessons, activeLessonId]);

  const relatedMaterials = useMemo(() => {
    if (!selectedChapter) return [];
    const mats = data?.materials ?? [];
    const matched = mats.filter(
      (m) =>
        m.chapterTitle?.toLowerCase() === selectedChapter.toLowerCase() ||
        (activeLesson && m.subjectName.toLowerCase() === activeLesson.subjectName.toLowerCase()),
    );
    return matched.length > 0 ? matched : mats.slice(0, 3);
  }, [selectedChapter, data?.materials, activeLesson]);

  const materialSubjects = useMemo(() => {
    const map = new Map<string, MaterialItem[]>();
    for (const m of data?.materials ?? []) {
      const sub = m.subjectName?.trim() || "Others";
      const list = map.get(sub) ?? [];
      list.push(m);
      map.set(sub, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "Others") return 1;
      if (b === "Others") return -1;
      return a.localeCompare(b);
    });
  }, [data?.materials]);

  const materialChapters = useMemo(() => {
    if (!matSubject) return [];
    const items = materialSubjects.find(([s]) => s === matSubject)?.[1] ?? [];
    const hasNamed = items.some((m) => m.chapterTitle && m.chapterTitle.trim().length > 0);
    if (!hasNamed) return [];
    const map = new Map<string, MaterialItem[]>();
    for (const m of items) {
      const ch = m.chapterTitle?.trim() || "Others";
      const list = map.get(ch) ?? [];
      list.push(m);
      map.set(ch, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "Others") return 1;
      if (b === "Others") return -1;
      return 0;
    });
  }, [matSubject, materialSubjects]);

  const visibleMaterials = useMemo(() => {
    if (!matSubject) return [];
    const items = materialSubjects.find(([s]) => s === matSubject)?.[1] ?? [];
    if (matSubject === "Others" || materialChapters.length === 0) return items;
    if (!matChapter) return [];
    return materialChapters.find(([c]) => c === matChapter)?.[1] ?? [];
  }, [matSubject, matChapter, materialSubjects, materialChapters]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader
        title={data?.course?.title ?? "My Learning"}
        subtitle={
          data?.course
            ? `${data.course.instructorName} · ${data.course.progressPercent}% Complete`
            : "Syllabus, materials, tasks & doubts"
        }
      />

      <View style={styles.segmentWrap}>
        {(
          [
            { key: "syllabus", label: "Syllabus" },
            { key: "materials", label: "Materials" },
            { key: "tasks", label: "Tasks" },
            { key: "doubts", label: "Doubts" },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={({ pressed }) => [
                styles.segmentBtn,
                active && styles.segmentBtnActive,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[styles.segmentText, active && styles.segmentTextActive]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        onScroll={scrollCtx?.onScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
          />
        }
      >
        {isLoading ? (
          <View style={{ gap: spacing.md }}>
            <SkeletonCard />
            <SkeletonCard />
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
          <View style={{ gap: spacing.md }}>
            {!selectedChapter ? (
              syllabusChapters.length === 0 ? (
                <EmptyState
                  title="No chapters published yet"
                  body="Chapters added by your institute will appear here."
                />
              ) : (
                syllabusChapters.map(([chName, lessons], idx) => {
                  const doneCount = lessons.filter((l) => l.isCompleted).length;
                  return (
                    <FadeSlideIn key={chName} delay={idx * 40}>
                      <AnimatedPressable
                        onPress={() => {
                          setSelectedChapter(chName);
                          setActiveLessonId(lessons[0]?.id ?? null);
                        }}
                        style={styles.card}
                      >
                        <View
                          style={[
                            styles.matIcon,
                            {
                              backgroundColor: chName === "Others" ? "#FEF3C7" : colors.primarySoft,
                            },
                          ]}
                        >
                          <Ionicons
                            name={chName === "Others" ? "sparkles" : "folder-open"}
                            size={20}
                            color={chName === "Others" ? "#D97706" : colors.primary}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.subjectTag}>
                            {lessons[0]?.subjectName || "CHAPTER"}
                          </Text>
                          <Text style={styles.lessonTitle}>{chName}</Text>
                          <Text style={styles.metaText}>
                            {lessons.length} videos · {doneCount}/{lessons.length} completed
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                      </AnimatedPressable>
                    </FadeSlideIn>
                  );
                })
              )
            ) : (
              <View style={{ gap: spacing.md }}>
                <AnimatedPressable
                  onPress={() => {
                    setSelectedChapter(null);
                    setActiveLessonId(null);
                  }}
                  style={styles.backBar}
                >
                  <Ionicons name="arrow-back" size={16} color={colors.primary} />
                  <Text style={styles.backText}>All Chapters › {selectedChapter}</Text>
                </AnimatedPressable>

                {activeLesson ? (
                  <>
                    <View style={styles.playerWrap}>
                      <View style={styles.playerBox}>
                        {activeLesson.videoUrl ? (
                          <InAppMediaViewer
                            mode="video"
                            url={activeLesson.videoUrl}
                            title={activeLesson.title}
                          />
                        ) : (
                          <View style={styles.lockedVideoBox}>
                            <Ionicons name="videocam-off-outline" size={28} color="#94A3B8" />
                            <Text style={styles.lockedVideoText}>No video available</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.playerFooter}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.lessonTitle}>{activeLesson.title}</Text>
                          <Text style={styles.metaText}>
                            Ad-Free Player · {activeLesson.durationMinutes} min
                          </Text>
                        </View>
                        {activeLesson.videoUrl ? (
                          <View style={styles.playerActions}>
                            <Pressable
                              onPress={() => setFullscreenVideo(true)}
                              style={styles.castBtn}
                            >
                              <Ionicons name="expand-outline" size={16} color={colors.primary} />
                              <Text style={styles.castBtnText}>Fullscreen</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => void Linking.openURL(activeLesson.videoUrl!)}
                              style={styles.castBtn}
                            >
                              <Ionicons name="tv-outline" size={16} color={colors.primary} />
                              <Text style={styles.castBtnText}>Cast</Text>
                            </Pressable>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.completeBtnWrap}>
                        <Pressable
                          onPress={() => completeMutation.mutate(activeLesson.id)}
                          disabled={completeMutation.isPending}
                          style={({ pressed }) => [
                            styles.completeBtn,
                            activeLesson.isCompleted && styles.completeBtnDone,
                            pressed && { opacity: 0.9 },
                          ]}
                        >
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color={activeLesson.isCompleted ? colors.success : "#FFFFFF"}
                          />
                          <Text
                            style={[
                              styles.completeBtnText,
                              activeLesson.isCompleted && { color: colors.success },
                            ]}
                          >
                            {completeMutation.isPending
                              ? "Saving progress..."
                              : activeLesson.isCompleted
                                ? "Lesson Completed ✓"
                                : "Mark Lesson Complete"}
                          </Text>
                        </Pressable>
                      </View>
                    </View>

                    {activeLesson.notesSummary ? (
                      <View style={styles.chapterBox}>
                        <View style={styles.notesHeader}>
                          <Ionicons name="document-text-outline" size={18} color={colors.primary} />
                          <Text style={[styles.chapterTitle, { marginBottom: 0 }]}>
                            Chapter Notes
                          </Text>
                        </View>
                        <Text style={styles.notesBody}>{activeLesson.notesSummary}</Text>
                      </View>
                    ) : null}
                  </>
                ) : null}

                {/* Multi-Video Tabs inside Chapter */}
                <View style={styles.chapterBox}>
                  <Text style={styles.chapterTitle}>
                    Videos in {selectedChapter} ({chapterLessons.length})
                  </Text>
                  <View style={{ gap: spacing.sm }}>
                    {chapterLessons.map((lesson, idx) => {
                      const isPlaying = activeLesson?.id === lesson.id;
                      return (
                        <AnimatedPressable
                          key={lesson.id}
                          onPress={() => setActiveLessonId(lesson.id)}
                          style={[styles.lessonRow, isPlaying && styles.lessonRowActive]}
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
                              name={lesson.isCompleted ? "checkmark" : "play"}
                              size={16}
                              color={lesson.isCompleted ? colors.success : colors.primary}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.lessonTitle} numberOfLines={2}>
                              Video {idx + 1}: {lesson.title}
                            </Text>
                            <Text style={styles.metaText}>{lesson.durationMinutes} min</Text>
                          </View>
                          <StatusBadge
                            label={isPlaying ? "Playing" : lesson.isCompleted ? "Done" : "Play"}
                            tone={
                              isPlaying ? "primary" : lesson.isCompleted ? "success" : "primary"
                            }
                          />
                        </AnimatedPressable>
                      );
                    })}
                  </View>
                </View>

                {/* Related Study Materials right below the Chapter Videos */}
                <View style={styles.chapterBox}>
                  <Text style={styles.chapterTitle}>Related Study Materials</Text>
                  {relatedMaterials.length === 0 ? (
                    <Text style={styles.metaText}>No materials linked to this chapter.</Text>
                  ) : (
                    <View style={{ gap: spacing.sm }}>
                      {relatedMaterials.map((m) => (
                        <AnimatedPressable
                          key={m.id}
                          onPress={() => setViewerMaterial(m)}
                          style={styles.lessonRow}
                        >
                          <View style={styles.matIcon}>
                            <Ionicons name="document-text" size={18} color={colors.primary} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.lessonTitle}>{m.title}</Text>
                            <Text style={styles.metaText}>
                              {m.fileSizeLabel} · {m.allowDownload ? "Downloadable" : "View Only"}
                            </Text>
                          </View>
                          <Ionicons name="eye-outline" size={18} color={colors.primary} />
                        </AnimatedPressable>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            )}
          </View>
        ) : tab === "materials" ? (
          <View style={{ gap: spacing.md }}>
            {matSubject ? (
              <AnimatedPressable
                onPress={() => {
                  if (matChapter) setMatChapter(null);
                  else setMatSubject(null);
                }}
                style={styles.backBar}
              >
                <Ionicons name="arrow-back" size={16} color={colors.primary} />
                <Text style={styles.backText}>
                  {matChapter ? `${matSubject} › ${matChapter}` : `Subjects › ${matSubject}`}
                </Text>
              </AnimatedPressable>
            ) : null}

            {!matSubject ? (
              materialSubjects.length === 0 ? (
                <EmptyState
                  title="No materials yet"
                  body="PDFs, images, PPTs and study notes will appear here."
                />
              ) : (
                materialSubjects.map(([subName, items], idx) => (
                  <FadeSlideIn key={subName} delay={idx * 40}>
                    <AnimatedPressable
                      onPress={() => {
                        setMatSubject(subName);
                        setMatChapter(null);
                      }}
                      style={styles.card}
                    >
                      <View
                        style={[
                          styles.matIcon,
                          {
                            backgroundColor: subName === "Others" ? "#FEF3C7" : colors.successSoft,
                          },
                        ]}
                      >
                        <Ionicons
                          name="document-text"
                          size={20}
                          color={subName === "Others" ? "#D97706" : colors.success}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lessonTitle}>{subName}</Text>
                        <Text style={styles.metaText}>{items.length} notes / PDFs / images</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                    </AnimatedPressable>
                  </FadeSlideIn>
                ))
              )
            ) : matSubject !== "Others" && materialChapters.length > 0 && !matChapter ? (
              materialChapters.map(([chName, items], idx) => (
                <FadeSlideIn key={chName} delay={idx * 40}>
                  <AnimatedPressable onPress={() => setMatChapter(chName)} style={styles.card}>
                    <View style={styles.matIcon}>
                      <Ionicons name="folder-open" size={20} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.lessonTitle}>{chName}</Text>
                      <Text style={styles.metaText}>{items.length} items</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                  </AnimatedPressable>
                </FadeSlideIn>
              ))
            ) : (
              visibleMaterials.map((m, idx) => (
                <FadeSlideIn key={m.id} delay={idx * 40}>
                  <AnimatedPressable onPress={() => setViewerMaterial(m)} style={styles.card}>
                    <View style={styles.matIcon}>
                      <Ionicons
                        name={m.blockScreenshots ? "shield-checkmark" : "document-text"}
                        size={20}
                        color={m.blockScreenshots ? "#DC2626" : colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.lessonTitle}>{m.title}</Text>
                      <Text style={styles.metaText}>
                        {m.subjectName} · {m.fileSizeLabel}
                        {!m.allowDownload ? " · View Only" : " · Downloadable"}
                      </Text>
                    </View>
                    <Ionicons name="eye-outline" size={18} color={colors.primary} />
                  </AnimatedPressable>
                </FadeSlideIn>
              ))
            )}
          </View>
        ) : tab === "tasks" ? (
          <View style={{ gap: spacing.md }}>
            {data.assignments.map((a) => (
              <View key={a.id} style={styles.chapterBox}>
                <View style={styles.rowBetween}>
                  <StatusBadge
                    label={a.status.toUpperCase()}
                    tone={a.status === "graded" ? "success" : "primary"}
                  />
                  <Text style={styles.metaText}>{a.dueDateLabel}</Text>
                </View>
                <Text style={[styles.lessonTitle, { marginTop: 8 }]}>{a.title}</Text>
                <Text style={styles.metaText}>{a.instructions}</Text>
                {a.status === "pending" ? (
                  <View style={styles.submitRow}>
                    <TextInput
                      value={submissionDraft[a.id] ?? ""}
                      onChangeText={(txt) => setSubmissionDraft((p) => ({ ...p, [a.id]: txt }))}
                      placeholder="Paste link or solution summary..."
                      placeholderTextColor={colors.muted}
                      style={styles.input}
                    />
                    <AnimatedPressable
                      onPress={() => {
                        const val = submissionDraft[a.id]?.trim();
                        if (val) submitTask.mutate({ id: a.id, text: val });
                      }}
                      style={styles.sendBtn}
                    >
                      <Text style={styles.sendText}>Submit</Text>
                    </AnimatedPressable>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        ) : (
          <View style={{ gap: spacing.md }}>
            <View style={styles.chapterBox}>
              <Text style={styles.chapterTitle}>Ask a doubt about {data.course.title}</Text>
              <View style={styles.submitRow}>
                <TextInput
                  value={doubtText}
                  onChangeText={setDoubtText}
                  placeholder="Write your doubt..."
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
                <AnimatedPressable
                  onPress={() => {
                    if (doubtText.trim().length >= 5) askDoubt.mutate();
                  }}
                  style={styles.sendBtn}
                >
                  <Text style={styles.sendText}>Ask</Text>
                </AnimatedPressable>
              </View>
            </View>
            {data.doubts.map((d) => (
              <View key={d.id} style={styles.chapterBox}>
                <StatusBadge label={d.status.toUpperCase()} tone="primary" />
                <Text style={[styles.lessonTitle, { marginTop: 8 }]}>{d.question}</Text>
                {d.teacherReply ? (
                  <Text style={[styles.metaText, { marginTop: 6, color: colors.text }]}>
                    Faculty: {d.teacherReply}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Fullscreen Video Modal */}
      <Modal
        visible={fullscreenVideo}
        animationType="fade"
        presentationStyle="fullScreen"
        onRequestClose={() => setFullscreenVideo(false)}
      >
        <SafeAreaView style={styles.fullscreenSafe} edges={["top", "bottom"]}>
          <View style={styles.fullscreenHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fullscreenTitle} numberOfLines={1}>
                {activeLesson?.title ?? "Video Player"}
              </Text>
              <Text style={styles.fullscreenSub}>{selectedChapter} · Ad-Free Fullscreen</Text>
            </View>
            <Pressable onPress={() => setFullscreenVideo(false)} style={styles.fullscreenCloseBtn}>
              <Ionicons name="close" size={22} color="#FFFFFF" />
            </Pressable>
          </View>
          <View style={{ flex: 1 }}>
            {activeLesson?.videoUrl ? (
              <InAppMediaViewer
                mode="video"
                url={activeLesson.videoUrl}
                title={activeLesson.title}
              />
            ) : null}
          </View>
        </SafeAreaView>
      </Modal>

      {/* In-App Full-Screen Universal PDF / Image / PPT / Google Drive Reader Modal */}
      <Modal
        visible={Boolean(viewerMaterial)}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setViewerMaterial(null)}
      >
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
          <View style={styles.readerHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.lessonTitle} numberOfLines={1}>
                {viewerMaterial?.title}
              </Text>
              <Text style={styles.metaText}>
                {viewerMaterial?.subjectName} · {viewerMaterial?.fileSizeLabel}
              </Text>
            </View>
            <Pressable onPress={() => setViewerMaterial(null)} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>

          {viewerMaterial?.blockScreenshots ? (
            <View style={styles.protectBanner}>
              <Ionicons name="shield-checkmark" size={16} color="#DC2626" />
              <Text style={styles.protectText}>
                Screenshot & Copy Protection Active (View Only)
              </Text>
            </View>
          ) : null}

          <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
            {viewerMaterial ? (
              <InAppMediaViewer
                mode="document"
                url={viewerMaterial.externalUrl}
                title={viewerMaterial.title}
                fileType={viewerMaterial.fileType}
                blockScreenshots={viewerMaterial.blockScreenshots}
              />
            ) : null}
          </View>

          <View style={styles.readerFooter}>
            {viewerMaterial?.allowDownload ? (
              <Pressable
                onPress={() => {
                  if (viewerMaterial) void Linking.openURL(viewerMaterial.externalUrl);
                }}
                style={[styles.sendBtn, { flex: 1, alignItems: "center" }]}
              >
                <Text style={styles.sendText}>Download / Open File</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() =>
                  Alert.alert(
                    "View Only",
                    "Downloading is disabled by your institute for this study material.",
                  )
                }
                style={[
                  styles.segmentBtn,
                  { flex: 1, height: 42, borderWidth: 1, borderColor: colors.border },
                ]}
              >
                <Text style={styles.segmentText}>View Only (Download Disabled)</Text>
              </Pressable>
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  segmentWrap: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    gap: 4,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 6,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBtnActive: { backgroundColor: colors.primary },
  segmentText: { fontSize: 13, fontWeight: "700", color: colors.textSecondary },
  segmentTextActive: { color: "#FFFFFF" },
  content: { padding: spacing.xl, paddingBottom: 120, gap: spacing.md },
  backBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backText: { fontSize: 13, fontWeight: "700", color: colors.primary },
  subjectTag: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.primary,
    textTransform: "uppercase",
  },
  playerWrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...cardShadow,
  },
  playerBox: { width: "100%", height: 220, backgroundColor: "#000000" },
  lockedVideoBox: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  lockedVideoText: { color: "#CBD5E1", fontSize: 13, fontWeight: "600" },
  playerFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
    padding: spacing.lg,
  },
  playerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  castBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  castBtnText: { fontSize: 12, fontWeight: "700", color: colors.primary },
  completeBtnWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  completeBtn: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  completeBtnDone: { backgroundColor: colors.successSoft },
  completeBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  notesHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  notesBody: { fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  fullscreenSafe: { flex: 1, backgroundColor: "#000000" },
  fullscreenHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: "#0B1120",
  },
  fullscreenTitle: { fontSize: 15, fontWeight: "700", color: "#FFFFFF" },
  fullscreenSub: { fontSize: 12, color: "#94A3B8", marginTop: 2 },
  fullscreenCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  chapterBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...cardShadow,
  },
  chapterTitle: { fontSize: 15, fontWeight: "800", color: colors.text, marginBottom: spacing.md },
  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: 6,
    borderRadius: radius.sm,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  lessonRowActive: { backgroundColor: colors.primarySoft },
  lessonIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  lessonTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  metaText: { fontSize: 12, color: colors.muted, marginTop: 2 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...cardShadow,
  },
  matIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  submitRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: colors.text,
    backgroundColor: colors.canvas,
  },
  sendBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: "center",
  },
  sendText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  readerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.surfaceSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  readerFooter: {
    flexDirection: "row",
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  protectBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: "#FEF2F2",
  },
  protectText: { flex: 1, fontSize: 12, fontWeight: "700", color: "#B91C1C" },
});
