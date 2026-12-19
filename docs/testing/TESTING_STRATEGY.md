# Testing Strategy

- **Unit tests:** Vitest across `apps/api`, `apps/student-web`, `apps/admin-web`, and shared packages as logic is added.
- **Integration tests:** API module tests against an isolated test PostgreSQL database verifying real queries and tenant isolation.
- **E2E tests:** Playwright (`playwright.config.ts` configured in both web apps) for critical student and admin user journeys.
- **Mobile tests:** Expo/Jest-compatible test setup to be added when screens and hooks are implemented.
- **Foundation status:** Smoke tests exist in `apps/api/tests/health.test.ts`, `apps/student-web/tests/smoke.test.ts`, and `apps/admin-web/tests/smoke.test.ts`.
