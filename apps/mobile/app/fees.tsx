import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, FadeSlideIn, SkeletonCard } from "../components/Motion";
import { ErrorState, ScreenHeader, StatusBadge } from "../components/UI";
import { apiRequest } from "../lib/api";
import { colors, radius, spacing } from "../theme/tokens";

interface FeesPayload {
  summary: { pendingAmount: number; paidAmount: number };
  invoices: Array<{
    id: string;
    title: string;
    amountInr: number;
    dueDateLabel: string;
    status: string;
    receiptNumber: string | null;
    paymentMethod: string | null;
    paidAtLabel: string | null;
  }>;
}

/**
 * 83–91. Fee Overview, Pending Payments, Demo Checkout & Receipts.
 */
export default function FeesScreen() {
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student-fees"],
    queryFn: () => apiRequest<FeesPayload>("/api/v1/student/fees"),
  });

  const payMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/api/v1/student/fees/${id}/pay`, {
        method: "POST",
        body: JSON.stringify({ paymentMethod: "UPI (Demo)" }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["student-fees"] }),
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScreenHeader title="Fees & Payments" subtitle="Invoices & receipts" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {isLoading ? (
          <SkeletonCard height={140} />
        ) : isError || !data ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load fees."}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <FadeSlideIn>
              <View style={styles.summaryRow}>
                <View style={styles.summaryCard}>
                  <Text style={styles.meta}>Pending due</Text>
                  <Text style={[styles.amount, { color: colors.error }]}>
                    ₹{data.summary.pendingAmount.toLocaleString("en-IN")}
                  </Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.meta}>Total paid</Text>
                  <Text style={[styles.amount, { color: colors.success }]}>
                    ₹{data.summary.paidAmount.toLocaleString("en-IN")}
                  </Text>
                </View>
              </View>
            </FadeSlideIn>

            <View style={{ gap: spacing.lg }}>
              {data.invoices.map((inv, idx) => (
                <FadeSlideIn key={inv.id} delay={idx * 60}>
                  <View style={styles.card}>
                    <View style={styles.rowBetween}>
                      <StatusBadge
                        label={inv.status.toUpperCase()}
                        tone={inv.status === "paid" ? "success" : "warning"}
                      />
                      <Text style={styles.meta}>{inv.dueDateLabel}</Text>
                    </View>
                    <Text style={styles.title}>{inv.title}</Text>
                    <Text style={styles.price}>₹{inv.amountInr.toLocaleString("en-IN")}</Text>

                    {inv.status === "paid" ? (
                      <View style={styles.receiptBox}>
                        <Text style={styles.receiptText}>
                          Receipt: {inv.receiptNumber} · {inv.paymentMethod}
                        </Text>
                        <Text style={styles.meta}>{inv.paidAtLabel}</Text>
                      </View>
                    ) : (
                      <AnimatedPressable
                        onPress={() => payMutation.mutate(inv.id)}
                        disabled={payMutation.isPending}
                        style={styles.payBtn}
                      >
                        <Text style={styles.payBtnText}>
                          {payMutation.isPending ? "Processing demo payment..." : "Pay now (Demo)"}
                        </Text>
                      </AnimatedPressable>
                    )}
                  </View>
                </FadeSlideIn>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 40 },
  summaryRow: { flexDirection: "row", gap: spacing.md },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 4,
  },
  amount: { fontSize: 22, fontWeight: "700" },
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
  price: { fontSize: 20, fontWeight: "700", color: colors.text },
  meta: { fontSize: 12, color: colors.muted },
  receiptBox: {
    backgroundColor: colors.successContainer,
    padding: spacing.md,
    borderRadius: radius.md,
    gap: 2,
  },
  receiptText: { fontSize: 12, fontWeight: "700", color: colors.onSuccessContainer },
  payBtn: {
    marginTop: 4,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: "center",
  },
  payBtnText: { color: colors.onPrimary, fontWeight: "700", fontSize: 14 },
});
