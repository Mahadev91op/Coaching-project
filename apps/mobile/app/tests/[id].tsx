import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../../components/UI";
import { apiRequest } from "../../lib/api";
import { colors, radius, spacing } from "../../theme/tokens";

interface TestDetailPayload {
  test: {
    id: string;
    title: string;
    subjectName: string;
    durationMinutes: number;
    totalMarks: number;
  };
  questions: Array<{
    id: string;
    questionText: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
  }>;
}

interface SubmitResult {
  score: number;
  totalMarks: number;
  correctCount: number;
  totalQuestions: number;
  accuracyPercent: number;
  review: Array<{
    questionId: string;
    questionText: string;
    selectedOption: string | null;
    correctOption: string;
    isCorrect: boolean;
    explanation: string;
  }>;
}

/**
 * 67–74. Test Instructions, Interactive Quiz, Question Palette, Submit & Answer Review.
 */
export default function TestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const [answers, setAnswers] = useState<Record<string, "A" | "B" | "C" | "D">>({});
  const [result, setResult] = useState<SubmitResult | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-test", id],
    queryFn: () => apiRequest<TestDetailPayload>(`/api/v1/student/tests/${id}`),
    enabled: Boolean(id),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiRequest<SubmitResult>(`/api/v1/student/tests/${id}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      }),
    onSuccess: (res) => {
      setResult(res);
      void qc.invalidateQueries({ queryKey: ["student-tests"] });
      void qc.invalidateQueries({ queryKey: ["student-home"] });
      void qc.invalidateQueries({ queryKey: ["student-performance"] });
    },
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader
        title={data?.test.title ?? "Test"}
        subtitle={data ? `${data.test.durationMinutes} mins · ${data.test.totalMarks} marks` : undefined}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={220} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load test."}
            onRetry={() => void refetch()}
          />
        ) : result ? (
          <FadeSlideIn>
            <View style={styles.resultHero}>
              <Text style={styles.resultScore}>
                {result.score} / {result.totalMarks}
              </Text>
              <Text style={styles.resultSub}>
                {result.correctCount} of {result.totalQuestions} correct · {result.accuracyPercent}%
                accuracy
              </Text>
            </View>
            <Text style={styles.sectionTitle}>Answer Review</Text>
            <View style={{ gap: spacing.md }}>
              {result.review.map((r, idx) => (
                <View key={r.questionId} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.qNum}>Q{idx + 1}</Text>
                    <StatusBadge
                      label={r.isCorrect ? "Correct" : "Incorrect"}
                      tone={r.isCorrect ? "success" : "error"}
                    />
                  </View>
                  <Text style={styles.qText}>{r.questionText}</Text>
                  <Text style={styles.meta}>
                    Your answer: {r.selectedOption ?? "Skipped"} · Correct: {r.correctOption}
                  </Text>
                  <Text style={styles.explanation}>{r.explanation}</Text>
                </View>
              ))}
            </View>
          </FadeSlideIn>
        ) : (
          <>
            {/* Question Palette */}
            <View style={styles.palette}>
              {data.questions.map((q, idx) => (
                <View
                  key={q.id}
                  style={[styles.paletteDot, answers[q.id] && styles.paletteDone]}
                >
                  <Text
                    style={[styles.paletteText, answers[q.id] && { color: colors.onPrimary }]}
                  >
                    {idx + 1}
                  </Text>
                </View>
              ))}
            </View>

            <View style={{ gap: spacing.lg }}>
              {data.questions.map((q, idx) => {
                const options: Array<{ key: "A" | "B" | "C" | "D"; text: string }> = [
                  { key: "A", text: q.optionA },
                  { key: "B", text: q.optionB },
                  { key: "C", text: q.optionC },
                  { key: "D", text: q.optionD },
                ];
                return (
                  <FadeSlideIn key={q.id} delay={idx * 50}>
                    <View style={styles.card}>
                      <Text style={styles.qNum}>Question {idx + 1}</Text>
                      <Text style={styles.qText}>{q.questionText}</Text>
                      <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                        {options.map((opt) => {
                          const selected = answers[q.id] === opt.key;
                          return (
                            <AnimatedPressable
                              key={opt.key}
                              onPress={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: opt.key }))
                              }
                              style={[styles.optRow, selected && styles.optSelected]}
                            >
                              <Text style={[styles.optKey, selected && { color: colors.primary }]}>
                                {opt.key}.
                              </Text>
                              <Text
                                style={[styles.optText, selected && { color: colors.primary }]}
                              >
                                {opt.text}
                              </Text>
                            </AnimatedPressable>
                          );
                        })}
                      </View>
                    </View>
                  </FadeSlideIn>
                );
              })}
            </View>

            <AnimatedPressable
              onPress={() => submitMutation.mutate()}
              disabled={submitMutation.isPending}
              style={styles.submitBtn}
            >
              <Text style={styles.submitText}>
                {submitMutation.isPending ? "Grading on server..." : "Submit test & view result"}
              </Text>
            </AnimatedPressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 48 },
  palette: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  paletteDot: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  paletteDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  paletteText: { fontSize: 13, fontWeight: "700", color: colors.muted },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  qNum: { fontSize: 12, fontWeight: "700", color: colors.primary },
  qText: { fontSize: 15, fontWeight: "600", color: colors.text, lineHeight: 22 },
  optRow: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.canvas,
  },
  optSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryContainer,
  },
  optKey: { fontWeight: "700", color: colors.muted },
  optText: { flex: 1, fontSize: 14, color: colors.text, fontWeight: "500" },
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: "center",
  },
  submitText: { color: colors.onPrimary, fontSize: 15, fontWeight: "700" },
  resultHero: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.lg,
  },
  resultScore: { fontSize: 34, fontWeight: "700", color: "#FFFFFF" },
  resultSub: { fontSize: 14, color: "#DBEAFE", fontWeight: "500" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: spacing.sm },
  meta: { fontSize: 12, color: colors.muted },
  explanation: { fontSize: 13, color: colors.text, backgroundColor: colors.surfaceSubtle, padding: spacing.md, borderRadius: radius.sm },
});
