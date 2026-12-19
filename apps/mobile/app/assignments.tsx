import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

interface AssignmentItem {
  id: string;
  subjectName: string;
  title: string;
  instructions: string;
  dueDateLabel: string;
  status: string;
  submissionText: string | null;
  teacherFeedback: string | null;
  score: number | null;
  maxScore: number;
}

/**
 * 50–56. Assignments, Submit Flow & Teacher Feedback.
 */
export default function AssignmentsScreen() {
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [submissionText, setSubmissionText] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-assignments"],
    queryFn: () => apiRequest<AssignmentItem[]>("/api/v1/student/assignments"),
  });

  const submitMutation = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) =>
      apiRequest(`/api/v1/student/assignments/${id}/submit`, {
        method: "POST",
        body: JSON.stringify({ submissionText: text }),
      }),
    onSuccess: () => {
      setActiveId(null);
      setSubmissionText("");
      void qc.invalidateQueries({ queryKey: ["student-assignments"] });
      void qc.invalidateQueries({ queryKey: ["student-home"] });
    },
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Assignments" subtitle="Tasks, submissions & feedback" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={130} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load assignments."}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={{ gap: spacing.lg }}>
            {data.map((item, idx) => (
              <FadeSlideIn key={item.id} delay={idx * 55}>
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <StatusBadge
                      label={item.status.toUpperCase()}
                      tone={
                        item.status === "graded"
                          ? "success"
                          : item.status === "submitted"
                            ? "primary"
                            : "warning"
                      }
                    />
                    <Text style={styles.meta}>{item.dueDateLabel}</Text>
                  </View>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.body}>{item.instructions}</Text>

                  {item.score !== null ? (
                    <Text style={styles.score}>
                      Score: {item.score}/{item.maxScore}
                    </Text>
                  ) : null}

                  {item.teacherFeedback ? (
                    <View style={styles.feedbackBox}>
                      <Text style={styles.feedbackLabel}>Teacher feedback</Text>
                      <Text style={styles.feedbackText}>{item.teacherFeedback}</Text>
                    </View>
                  ) : null}

                  {item.status === "pending" && activeId !== item.id ? (
                    <AnimatedPressable
                      onPress={() => setActiveId(item.id)}
                      style={styles.btn}
                    >
                      <Text style={styles.btnText}>Submit solution</Text>
                    </AnimatedPressable>
                  ) : null}

                  {activeId === item.id ? (
                    <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                      <TextInput
                        value={submissionText}
                        onChangeText={setSubmissionText}
                        multiline
                        placeholder="Paste solution summary or GitHub/Drive link..."
                        style={styles.input}
                      />
                      <AnimatedPressable
                        onPress={() =>
                          submitMutation.mutate({ id: item.id, text: submissionText })
                        }
                        style={styles.btn}
                      >
                        <Text style={styles.btnText}>
                          {submitMutation.isPending ? "Submitting..." : "Confirm submission"}
                        </Text>
                      </AnimatedPressable>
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
  title: { fontSize: 16, fontWeight: "700", color: colors.text },
  body: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  meta: { fontSize: 12, color: colors.muted },
  score: { fontSize: 13, fontWeight: "700", color: colors.success },
  feedbackBox: {
    backgroundColor: colors.successContainer,
    padding: spacing.md,
    borderRadius: radius.md,
    gap: 2,
  },
  feedbackLabel: { fontSize: 12, fontWeight: "700", color: colors.onSuccessContainer },
  feedbackText: { fontSize: 13, color: colors.onSuccessContainer },
  input: {
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: spacing.md,
    minHeight: 80,
    textAlignVertical: "top",
    color: colors.text,
  },
  btn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: "center",
  },
  btnText: { color: colors.onPrimary, fontWeight: "600", fontSize: 14 },
});
