# Security Architecture

> **STATUS: PLANNED — Security baseline specification. Not implemented yet.**

## Defense-in-Depth Layers

1. **Transport:** HTTPS/TLS everywhere in staging and production; strict CORS allowlist.
2. **Authentication:** Better Auth session management (`HttpOnly`/`Secure` cookies on web, OS secure storage on mobile).
3. **Tenant Context:** Server-side resolution of `tenantId` — never trusting client-supplied IDs.
4. **Authorization (RBAC):** Default-deny backend permission checks with branch/resource scoping.
5. **Input Validation:** Zod schemas on all HTTP inputs, query params, env vars, and webhook payloads.
6. **Data Isolation:** Mandatory `tenant_id` predicates in repositories + planned PostgreSQL RLS.
7. **Webhook Security:** Raw-body HMAC signature verification + idempotency for Razorpay webhooks.
8. **Auditability:** Immutable audit logs for privileged and cross-tenant operations.
9. **Secret Management:** Zero secrets in git; strict separation of public (`NEXT_PUBLIC_*` / `EXPO_PUBLIC_*`) and server-only env vars.
