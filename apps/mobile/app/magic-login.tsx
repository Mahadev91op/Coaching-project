import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Text, Button } from "react-native-paper";
import { useLocalSearchParams, useRouter } from "expo-router";
import { apiRequest, setActiveCourseId, setActiveUserId } from "../lib/api";

interface MagicLoginResponse {
  user: { id: string; fullName: string; email: string };
  enrolledCoursesCount: number;
  defaultCourseId: string | null;
}

export default function MobileMagicLoginScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("Invalid auto-login link.");
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const res = await apiRequest<MagicLoginResponse>("/api/v1/auth/magic-login", {
          method: "POST",
          body: JSON.stringify({ token }),
        });
        if (cancelled) return;
        setActiveUserId(res.user.id);
        if (res.defaultCourseId) {
          setActiveCourseId(res.defaultCourseId);
        }
        router.replace(res.enrolledCoursesCount > 0 ? "/(tabs)" : "/explore");
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Auto-login link expired or invalid.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, router]);

  return (
    <View style={styles.container}>
      {error ? (
        <>
          <Text variant="titleMedium" style={styles.title}>
            Auto-Login Failed
          </Text>
          <Text style={styles.subtitle}>{error}</Text>
          <Button mode="contained" onPress={() => router.replace("/login")} style={styles.btn}>
            Go to Login
          </Button>
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color="#155EEF" />
          <Text variant="titleMedium" style={styles.title}>
            Signing you in automatically...
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#F8FAFC",
  },
  title: {
    marginTop: 16,
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "center",
  },
  subtitle: {
    marginTop: 8,
    color: "#475569",
    textAlign: "center",
  },
  btn: {
    marginTop: 20,
    backgroundColor: "#155EEF",
  },
});
