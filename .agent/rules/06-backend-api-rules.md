# 06 — Backend API Rules

1. `apps/api` is a **Hono + Node.js + TypeScript** modular monolith.
2. Group endpoints by domain under `src/modules/<module>/` with `routes`, `service`, `repository`, `schema`, `types`, and `test` files.
3. Validate every path param, query param, header, and JSON body with **Zod** before calling service logic.
4. Establish authenticated actor and verified `tenantId` in middleware before entering tenant-scoped handlers.
5. Keep external providers (`r2`, `razorpay`, `youtube`, `google-drive`, `email`) isolated behind adapters inside `src/integrations/`.
6. Return responses conforming to the standard API envelope defined in `@devsamp/types` and `docs/api/API_ERROR_FORMAT.md`.
7. Never leak stack traces, SQL errors, or secrets in HTTP error responses.
8. Verify webhook signatures (e.g., Razorpay) using raw request bodies and timing-safe comparison before processing events.
