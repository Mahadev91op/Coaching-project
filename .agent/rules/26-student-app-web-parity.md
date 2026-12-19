# 26. Student Mobile App & Student Web Feature Parity Rule

Every feature, flow, and user capability added to `apps/mobile` (Student Mobile App) MUST also be implemented in `apps/student-web` (Student Website), and vice versa, unless a hardware-only native capability requires a web equivalent.

## Mandatory Parity Rules

1. **Same Features, Platform-Appropriate UI**:
   - Mobile (`apps/mobile`) uses React Native / Expo UI (`AnimatedPressable`, `LinearGradient`, native tabs, `expo-notifications`).
   - Web (`apps/student-web`) uses Next.js App Router + Tailwind CSS Light-Blue theme (`PublicHeader`, `PortalShell`, Web Audio / `window.Notification`).
   - Both MUST expose the exact same user flows, validations, and live Neon PostgreSQL endpoints.

2. **Pre-Enrollment vs In-Dashboard Separation**:
   - When a logged-in student is on the public/courses experience (`Explore` on Mobile, `PublicHeader` / `/courses` on Web), clicking the Profile icon MUST open the **Pre-Enrollment Account Profile** (`/account-profile` on Mobile, `/account` on Web) — NOT the in-batch Dashboard Profile (`/(tabs)/profile` on Mobile, `/dashboard/profile` on Web).
   - Clicking `Dashboard` with `0` enrolled courses MUST show the `"First of all, buy a course"` prompt with links to browse courses and open Account Profile on BOTH Mobile and Web.

3. **Auth & Session Parity**:
   - Both apps share the exact same Neon DB `users` records via `/api/v1/auth/check-account`, `/api/v1/auth/register`, `/api/v1/auth/send-email-otp`, and `/api/v1/auth/verify-email-otp`.
   - Phone and linked Email resolve to the same account across both platforms.
   - Sessions persist indefinitely until explicit Sign out (`AsyncStorage` on Mobile, `localStorage` + long-lived cookie on Web).
