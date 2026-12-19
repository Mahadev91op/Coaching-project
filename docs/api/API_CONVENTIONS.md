# API Conventions

> **STATUS: PLANNED — Applies to all upcoming endpoints under `apps/api/src/modules/`.**

- **Base prefix:** `/api/v1/` (health check lives at `/health`).
- **Naming:** Lowercase plural nouns with kebab-case segments (e.g., `/api/v1/live-classes`, `/api/v1/question-bank`).
- **Methods:** `GET` (read), `POST` (create/action), `PATCH` (partial update), `DELETE` (soft or hard delete per domain).
- **Pagination:** `?page=1&limit=20` (max `limit=100`).
- **Dates & Times:** ISO 8601 UTC strings.
- **Currency:** Integer minor units (e.g., paise) + currency code (`INR`).
- **Validation:** Every endpoint validates params/query/body via Zod.
