import React, { useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { EmptyState, ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

interface MaterialItem {
  id: string;
  subjectName: string;
  title: string;
  fileType: string;
  fileSizeLabel: string;
  externalUrl: string;
  isFavourite: boolean;
  isDownloaded: boolean;
}

/**
 * 44–49. Study Materials, Subject Notes, Favourites & Downloads.
 */
export default function MaterialsScreen() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | "fav" | "downloaded">("all");
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-materials"],
    queryFn: () => apiRequest<MaterialItem[]>("/api/v1/student/materials"),
  });

  const favMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/api/v1/student/materials/${id}/favourite`, { method: "POST" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["student-materials"] }),
  });

  const filtered = (data ?? []).filter((m) =>
    filter === "fav" ? m.isFavourite : filter === "downloaded" ? m.isDownloaded : true,
  );

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Study Materials" subtitle="PDF notes & cheat sheets" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.tabs}>
          {[
            { key: "all" as const, label: "All" },
            { key: "fav" as const, label: "Favourites" },
            { key: "downloaded" as const, label: "Downloaded" },
          ].map((t) => (
            <AnimatedPressable
              key={t.key}
              onPress={() => setFilter(t.key)}
              style={[styles.tab, filter === t.key && styles.tabActive]}
            >
              <Text style={[styles.tabText, filter === t.key && { color: colors.onPrimary }]}>
                {t.label}
              </Text>
            </AnimatedPressable>
          ))}
        </View>

        {isLoading ? (
          <SkeletonCard height={100} />
        ) : isError ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load materials."}
            onRetry={() => void refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState title="No materials found" body="Try switching filters above." />
        ) : (
          <View style={{ gap: spacing.md }}>
            {filtered.map((item, idx) => (
              <FadeSlideIn key={item.id} delay={idx * 50}>
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <StatusBadge label={item.subjectName} tone="primary" />
                    <AnimatedPressable onPress={() => favMutation.mutate(item.id)}>
                      <Ionicons
                        name={item.isFavourite ? "star" : "star-outline"}
                        size={22}
                        color={item.isFavourite ? colors.warning : colors.muted}
                      />
                    </AnimatedPressable>
                  </View>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.meta}>
                    {item.fileType} · {item.fileSizeLabel} · Google Drive Link
                  </Text>
                  <AnimatedPressable
                    onPress={() => void Linking.openURL(item.externalUrl)}
                    style={styles.btn}
                  >
                    <Text style={styles.btnText}>Open PDF</Text>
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
  tabs: { flexDirection: "row", gap: spacing.sm },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: "600", color: colors.muted },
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
  meta: { fontSize: 12, color: colors.muted },
  btn: {
    marginTop: 4,
    backgroundColor: colors.primaryContainer,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: "center",
  },
  btnText: { color: colors.primary, fontWeight: "700", fontSize: 13 },
});
