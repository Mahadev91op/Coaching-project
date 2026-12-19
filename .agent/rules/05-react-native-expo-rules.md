# 05 — React Native & Expo Rules

1. Maintain a single shared Expo + React Native + TypeScript codebase in `apps/mobile` for Android and iOS.
2. Use **Expo Router** file-based routing under `app/`, keeping screens thin and delegating logic to `features/<feature>/`.
3. Use **React Native Paper** as the mobile UI kit; style consistently with the DevSamp design system (`docs/applications/DESIGN_SYSTEM.md`).
4. Use **TanStack Query** for server state with offline-aware retry defaults.
5. Never import browser DOM APIs (`window`, `document`), `@devsamp/ui-web`, or `@devsamp/database` inside `apps/mobile`.
6. Use `EXPO_PUBLIC_*` **only** for safe public values (like the API base URL). Never embed secrets, payment secret keys, or service tokens in the mobile bundle.
7. Store sensitive auth/session tokens using platform-secure storage (e.g., `expo-secure-store`) when auth is implemented — never plain `AsyncStorage`.
8. Test layouts on both small phones and tablets, respecting safe area insets and keyboard avoidance.
