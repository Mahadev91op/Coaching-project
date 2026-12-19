# 11 — API Contract Rules

1. Prefix versioned endpoints with `/api/v1/` (health checks live at `/health`).
2. Use RESTful nouns for resources (e.g., `/api/v1/courses`, `/api/v1/batches/:batchId/students`) and proper HTTP methods (`GET`, `POST`, `PATCH`, `DELETE`).
3. Wrap success responses in `{ success: true, data, meta? }` and error responses in `{ success: false, error: { code, message, details?, requestId? } }`.
4. Use consistent pagination (`page`, `limit`, max `100`) returning `{ page, limit, total, totalPages }` in `meta`.
5. Use ISO 8601 UTC timestamps (`2026-12-19T06:00:00Z`) for all date-time fields.
6. Support idempotency keys on payment/financial mutation endpoints when implemented.
7. Document breaking contract changes before shipping; avoid removing fields without a deprecation period.
