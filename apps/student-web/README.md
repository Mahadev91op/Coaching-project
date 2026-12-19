# `@devsamp/student-web`

Responsive student-facing website for the DevSamp Coaching Platform, built with Next.js App Router, React 19, TypeScript, Tailwind CSS v4, Lucide React, TanStack Query, and Zod.

STATUS: Foundation initialized — placeholder landing page only. No student features are implemented yet.

## Folder Structure

- `src/app/` — Next.js App Router routes and layouts.
- `src/features/` — Feature-oriented modules (`public-site`, `auth`, `dashboard`, `courses`, `learning-player`, `live-classes`, `notes`, `assignments`, `tests`, `results`, `attendance`, `fees`, `notifications`, `profile`, `settings`).
- `src/components/` — App-specific reusable components (shared primitives belong in `@devsamp/ui-web`).
- `src/hooks/`, `src/lib/`, `src/services/`, `src/styles/`, `src/types/`, `src/utils/`.
- `tests/` — Vitest and Playwright tests.

## Commands

```bash
pnpm --filter @devsamp/student-web dev
pnpm --filter @devsamp/student-web build
pnpm --filter @devsamp/student-web typecheck
pnpm --filter @devsamp/student-web lint
```
