"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export type AdminTheme = "dark" | "light";

interface AdminThemeContextValue {
  theme: AdminTheme;
  toggleTheme: () => void;
}

const AdminThemeContext = createContext<AdminThemeContextValue>({
  theme: "dark",
  toggleTheme: () => undefined,
});

export function useAdminTheme() {
  return useContext(AdminThemeContext);
}

const THEME_STORAGE_KEY = "devsamp_admin_theme";

export function Providers({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<AdminTheme>("dark");
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 300_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
        document.documentElement.setAttribute("data-admin-theme", saved);
        return;
      }
    } catch {
      // ignore storage read errors
    }
    document.documentElement.setAttribute("data-admin-theme", "dark");
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: AdminTheme = prev === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-admin-theme", next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage write errors
      }
      return next;
    });
  };

  return (
    <AdminThemeContext.Provider value={{ theme, toggleTheme }}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </AdminThemeContext.Provider>
  );
}
