import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenHeader } from "../components/UI";
import { cardShadow, colors, radius, spacing } from "../theme/tokens";

const SECTIONS = [
  {
    title: "1. Information We Collect",
    body: "We collect only essential details needed for your learning experience: full name, mobile number, batch enrollment, attendance logs, assignment submissions, and test performance.",
  },
  {
    title: "2. How We Use Your Data",
    body: "Your data is used to deliver classes, display personal progress, send timely reminders, issue receipts, and resolve support tickets.",
  },
  {
    title: "3. Data Protection",
    body: "We never sell student personal information. Passwords and payment credentials are never stored in plain text or exposed in application logs.",
  },
  {
    title: "4. Contact & Deletion Requests",
    body: "You can request profile updates or account support directly through the Help & Support section inside the app.",
  },
];

export default function PrivacyScreen() {
  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Privacy Policy" subtitle="Updated December 2026" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          {SECTIONS.map((s) => (
            <View key={s.title} style={styles.section}>
              <Text style={styles.heading}>{s.title}</Text>
              <Text style={styles.body}>{s.body}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.xl,
    ...cardShadow,
  },
  section: { gap: 6 },
  heading: { fontSize: 15, fontWeight: "700", color: colors.text },
  body: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
});
