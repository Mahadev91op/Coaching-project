# 13 — Testing & Quality Rules

1. **Test runners:** Vitest for unit and API integration tests; Playwright for web E2E tests; Expo/Jest-compatible tooling for mobile when screens are built.
2. **Test pyramid:** Prioritize fast unit tests for pure logic/schemas, integration tests for API modules + DB tenant isolation, and targeted E2E tests for critical user journeys.
3. **Mandatory security tests:** Every tenant-scoped endpoint needs tests proving cross-tenant read/write/delete is denied.
4. **No flaky tests:** Avoid arbitrary `sleep` calls; use deterministic fixtures and isolated test data.
5. **Honest reporting:** Never claim tests passed unless the command was executed and returned exit code 0.
6. **Bug fix rule:** Write a regression test reproducing the bug before or alongside the fix.
