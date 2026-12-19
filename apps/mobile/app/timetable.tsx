import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { EmptyState, ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

interface TimetableSlot {
  id: string;
  dayOfWeek: string;
  timeLabel: string;
  subjectName: string;
  instructorName: string;
  roomLabel: string;
  slotType: string;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;

/**
 * 81–82. Weekly Timetable & Daily Class Schedule.
 */
export default function TimetableScreen() {
  const [selectedDay, setSelectedDay] = useState<string>("Mon");
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-timetable"],
    queryFn: () => apiRequest<TimetableSlot[]>("/api/v1/student/timetable"),
  });

  const slots = (data ?? []).filter((s) => s.dayOfWeek === selectedDay);

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Timetable" subtitle="Weekly class schedule" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.dayRow}>
          {DAYS.map((day) => (
            <AnimatedPressable
              key={day}
              onPress={() => setSelectedDay(day)}
              style={[styles.dayPill, selectedDay === day && styles.dayActive]}
            >
              <Text style={[styles.dayText, selectedDay === day && { color: colors.onPrimary }]}>
                {day}
              </Text>
            </AnimatedPressable>
          ))}
        </View>

        {isLoading ? (
          <SkeletonCard height={110} />
        ) : isError ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load timetable."}
            onRetry={() => void refetch()}
          />
        ) : slots.length === 0 ? (
          <EmptyState title="No classes scheduled" body={`Free study day on ${selectedDay}.`} />
        ) : (
          <View style={{ gap: spacing.md }}>
            {slots.map((slot, idx) => (
              <FadeSlideIn key={slot.id} delay={idx * 55}>
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.time}>{slot.timeLabel}</Text>
                    <StatusBadge
                      label={slot.slotType.toUpperCase()}
                      tone={slot.slotType === "live" ? "error" : "primary"}
                    />
                  </View>
                  <Text style={styles.title}>{slot.subjectName}</Text>
                  <Text style={styles.meta}>
                    {slot.instructorName} · {slot.roomLabel}
                  </Text>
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
  dayRow: { flexDirection: "row", gap: spacing.sm },
  dayPill: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  dayActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayText: { fontSize: 13, fontWeight: "700", color: colors.muted },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: 6,
  },
  time: { fontSize: 13, fontWeight: "700", color: colors.primary },
  title: { fontSize: 16, fontWeight: "700", color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
});
