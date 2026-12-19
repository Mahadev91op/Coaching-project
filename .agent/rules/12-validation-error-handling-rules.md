# 12 — Validation & Error Handling Rules

1. Validate **all** untrusted inputs at system boundaries using **Zod**: HTTP bodies, query params, route params, environment variables, and external webhooks.
2. Share reusable schemas via `@devsamp/validation` so client forms and backend validation stay aligned (never treat client validation as sufficient security).
3. Map domain errors to explicit, stable error codes (e.g., `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `TENANT_ACCESS_DENIED`, `NOT_FOUND`, `CONFLICT`).
4. Never swallow errors silently with empty `catch {}` blocks.
5. Return user-safe error messages to clients; log full diagnostic details server-side with `requestId`.
6. Use appropriate HTTP status codes (`400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`).
