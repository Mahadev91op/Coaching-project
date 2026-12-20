import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  status: string;
  reply: string | null;
}

/**
 * 109–111. Help & Support Tickets.
 */
export default function SupportScreen() {
  const qc = useQueryClient();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-support"],
    queryFn: () => apiRequest<SupportTicket[]>("/api/v1/student/support"),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest("/api/v1/student/support", {
        method: "POST",
        body: JSON.stringify({ subject, message }),
      }),
    onSuccess: () => {
      setSubject("");
      setMessage("");
      void qc.invalidateQueries({ queryKey: ["student-support"] });
    },
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Help & Support" subtitle="Tickets & institute assistance" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <FadeSlideIn>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Create support ticket</Text>
            <TextInput
              value={subject}
              onChangeText={setSubject}
              placeholder="Subject"
              style={styles.input}
            />
            <TextInput
              value={message}
              onChangeText={setMessage}
              multiline
              placeholder="Describe your issue..."
              style={[styles.input, { minHeight: 74, textAlignVertical: "top" }]}
            />
            <AnimatedPressable
              onPress={() => createMutation.mutate()}
              disabled={
                createMutation.isPending || subject.trim().length < 3 || message.trim().length < 5
              }
              style={styles.btn}
            >
              <Text style={styles.btnText}>
                {createMutation.isPending ? "Submitting..." : "Submit ticket"}
              </Text>
            </AnimatedPressable>
          </View>
        </FadeSlideIn>

        <Text style={styles.sectionTitle}>Previous tickets</Text>
        {isLoading ? (
          <SkeletonCard height={100} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load tickets."}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={{ gap: spacing.md }}>
            {data.map((t, idx) => (
              <FadeSlideIn key={t.id} delay={idx * 50}>
                <View style={styles.card}>
                  <StatusBadge
                    label={t.status.toUpperCase()}
                    tone={t.status === "resolved" ? "success" : "warning"}
                  />
                  <Text style={styles.title}>{t.subject}</Text>
                  <Text style={styles.body}>{t.message}</Text>
                  {t.reply ? (
                    <View style={styles.replyBox}>
                      <Text style={styles.replyLabel}>Support reply</Text>
                      <Text style={styles.replyText}>{t.reply}</Text>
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
  title: { fontSize: 15, fontWeight: "700", color: colors.text },
  body: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  replyBox: {
    backgroundColor: colors.successContainer,
    padding: spacing.md,
    borderRadius: radius.md,
    gap: 2,
  },
  replyLabel: { fontSize: 12, fontWeight: "700", color: colors.onSuccessContainer },
  replyText: { fontSize: 13, color: colors.onSuccessContainer },
});
