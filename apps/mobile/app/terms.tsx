import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenHeader } from "../components/UI";
import { cardShadow, colors, radius, spacing } from "../theme/tokens";

const SECTIONS = [
  {
    title: "1. Account & Eligibility",
    body: "Students must provide accurate mobile number and profile details when registering. Account credentials are for individual learning use only.",
  },
  {
    title: "2. Learning Content & Access",
    body: "Recorded video lessons, live classes, PDF notes, tests, and assignments are provided exclusively for enrolled students. External links (such as YouTube Unlisted and Google Drive) remain subject to their respective platform policies.",
  },
  {
    title: "3. Fees & Payments",
    body: "Fee schedules, due dates, and digital receipts are displayed inside the Fees section. Live payments are processed securely through verified payment gateways.",
  },
  {
    title: "4. Acceptable Conduct",
    body: "Students must maintain respectful behavior in live classes, doubt discussions, and support tickets. Misuse may result in temporary account restriction.",
  },
];

export default function TermsScreen() {
  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Terms of Service" subtitle="Updated December 2026" />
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
