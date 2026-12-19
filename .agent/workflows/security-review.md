# Workflow: Security Review

1. **Tenant isolation check:** Walk through `docs/security/TENANT_ISOLATION_CHECKLIST.md`.
2. **Auth & RBAC check:** Verify default-deny middleware, zero trust in client roles, and resource ownership checks.
3. **Input & injection check:** Verify Zod validation, parameterized Drizzle queries, and webhook signature checks.
4. **Secrets & env check:** Confirm zero hardcoded secrets, safe `NEXT_PUBLIC_*` / `EXPO_PUBLIC_*` usage, and updated `.env.example`.
5. **Logging & privacy check:** Ensure PII, tokens, and secrets are redacted from logs.
6. **Report findings:** Classify by severity (Critical / High / Medium / Low) and propose minimal remediations.
