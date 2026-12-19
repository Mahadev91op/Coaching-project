import React, { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MD3LightTheme, PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AppFrame } from "../components/AppFrame";
import { hydrateSession } from "../lib/api";
import { colors } from "../theme/tokens";

const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    background: colors.canvas,
    surface: colors.surface,
    error: colors.error,
  },
};

export default function RootLayout() {
  useEffect(() => {
    void hydrateSession();
  }, []);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 15_000,
          },
        },
      }),
  );

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <PaperProvider theme={paperTheme}>
          <StatusBar style="dark" />
          <AppFrame>
            <Stack
              screenOptions={{
                headerShown: false,
                animation: "slide_from_right",
                contentStyle: { backgroundColor: colors.canvas },
              }}
            />
          </AppFrame>
        </PaperProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
