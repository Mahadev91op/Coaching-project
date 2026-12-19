# `@devsamp/api`

Centralized **modular monolith** backend API for the DevSamp Coaching Platform, built with Node.js, Hono, TypeScript, and Zod.

STATUS: Foundation initialized — only `/health` verification route exists. No product business logic is implemented yet.

## Folder Structure

- `src/modules/` — Domain modules (`auth`, `users`, `tenants`, `institutes`, `branches`, `students`, `parents`, `teachers`, `staff`, `courses`, `subjects`, `chapters`, `lessons`, `batches`, `timetable`, `live-classes`, `learning-materials`, `assignments`, `tests`, `question-bank`, `results`, `attendance`, `fees`, `payments`, `notifications`, `reports`, `certificates`, `support`, `audit-logs`, `integrations`, `platform-admin`).
- `src/common/` — Shared API errors, response helpers, and base classes.
- `src/config/` — Environment parsing and runtime configuration.
- `src/database/` — Drizzle ORM connection wiring and transaction helpers.
- `src/middleware/` — Auth, tenant context, rate limiting, logging, and error handling middleware.
- `src/plugins/` — Framework plugins and lifecycle hooks.
- `src/integrations/` — Isolated provider adapters (`r2`, `razorpay`, `youtube`, `google-drive`, `email`).
- `src/utils/` — API-local helper utilities.
- `src/types/` — API-local TypeScript types.
- `drizzle/` — Generated SQL migrations (future).
- `tests/` — Vitest unit and integration tests.

## Module Convention

Each domain module under `src/modules/<module>/` should follow this layout when implemented:

- `<module>.routes.ts` (HTTP route definitions / controller handlers)
- `<module>.service.ts` (domain business logic)
- `<module>.repository.ts` (tenant-scoped database queries)
- `<module>.schema.ts` (Zod request/response schemas, re-exporting from `@devsamp/validation` where shared)
- `<module>.types.ts` (module-specific types)
- `<module>.test.ts` (unit/integration tests)

## Commands

```bash
pnpm --filter @devsamp/api dev
pnpm --filter @devsamp/api build
pnpm --filter @devsamp/api typecheck
pnpm --filter @devsamp/api lint
pnpm --filter @devsamp/api test
```
