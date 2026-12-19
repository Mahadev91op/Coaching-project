import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

interface DoubtItem {
  id: string;
  courseName: string;
  chapterName: string;
  question: string;
  status: string;
  teacherName: string | null;
  teacherReply: string | null;
}

/**
 * 57–63. Doubt Dashboard, Ask a Doubt & Teacher Replies.
 */
export default function DoubtsScreen() {
  const qc = useQueryClient();
  const [question, setQuestion] = useState("");
  const [courseName, setCourseName] = useState("Data Structures & Algorithms");
  const [chapterName, setChapterName] = useState("Trees & Graphs");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-doubts"],
    queryFn: () => apiRequest<DoubtItem[]>("/api/v1/student/doubts"),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest("/api/v1/student/doubts", {
        method: "POST",
        body: JSON.stringify({ courseName, chapterName, question }),
      }),
    onSuccess: () => {
      setQuestion("");
      void qc.invalidateQueries({ queryKey: ["student-doubts"] });
    },
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Doubts" subtitle="Ask faculty & view replies" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <FadeSlideIn>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Ask a new doubt</Text>
            <TextInput
              value={courseName}
              onChangeText={setCourseName}
              placeholder="Course name"
              style={styles.input}
            />
            <TextInput
              value={chapterName}
              onChangeText={setChapterName}
              placeholder="Chapter"
              style={styles.input}
            />
            <TextInput
              value={question}
              onChangeText={setQuestion}
              multiline
              placeholder="Type your question clearly..."
              style={[styles.input, { minHeight: 74, textAlignVertical: "top" }]}
            />
            <AnimatedPressable
              onPress={() => createMutation.mutate()}
              disabled={createMutation.isPending || question.trim().length < 5}
              style={styles.btn}
            >
              <Text style={styles.btnText}>
                {createMutation.isPending ? "Posting to Neon DB..." : "Post doubt"}
              </Text>
            </AnimatedPressable>
          </View>
        </FadeSlideIn>

        <Text style={styles.sectionTitle}>My doubts history</Text>
        {isLoading ? (
          <SkeletonCard height={110} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load doubts."}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={{ gap: spacing.md }}>
            {data.map((item, idx) => (
              <FadeSlideIn key={item.id} delay={idx * 50}>
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <StatusBadge
                      label={item.status.toUpperCase()}
                      tone={item.status === "answered" ? "success" : "warning"}
                    />
                    <Text style={styles.meta}>{item.chapterName}</Text>
                  </View>
                  <Text style={styles.question}>{item.question}</Text>
                  {item.teacherReply ? (
                    <View style={styles.replyBox}>
                      <Text style={styles.replyAuthor}>{item.teacherName ?? "Faculty"}</Text>
                      <Text style={styles.replyText}>{item.teacherReply}</Text>
                    </View>
                  ) : null}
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
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  input: {
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  btn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: "center",
  },
  btnText: { color: colors.onPrimary, fontWeight: "600", fontSize: 14 },
  meta: { fontSize: 12, color: colors.muted },
  question: { fontSize: 15, fontWeight: "600", color: colors.text, lineHeight: 21 },
  replyBox: {
    backgroundColor: colors.primaryContainer,
    padding: spacing.md,
    borderRadius: radius.md,
    gap: 2,
  },
  replyAuthor: { fontSize: 12, fontWeight: "700", color: colors.primary },
  replyText: { fontSize: 13, color: colors.onPrimaryContainer, lineHeight: 19 },
});
