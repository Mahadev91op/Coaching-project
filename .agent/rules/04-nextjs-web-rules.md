# 04 — Next.js Web Rules

1. Use the **App Router** (`src/app/`) in both `apps/student-web` and `apps/admin-web`.
2. Default to **Server Components**; add `"use client"` only for interactive UI, hooks, event handlers, or TanStack Query consumers.
3. Organize feature code under `src/features/<feature>/`, keeping `src/app/` routes thin.
4. Use **Tailwind CSS v4** with clean design tokens matching `docs/applications/DESIGN_SYSTEM.md`.
5. Use **Lucide React** for icons; avoid mixing multiple icon packs.
6. Use **TanStack Query** for client-side server state caching, mutations, and invalidation. Do not copy API data into unnecessary global stores.
7. Never expose server-only secrets via `NEXT_PUBLIC_*` environment variables.
8. Never rely on client-side route guards alone for authorization — the backend API enforces all access checks.
9. Reuse shared components from `@devsamp/ui-web`, schemas from `@devsamp/validation`, and HTTP helpers from `@devsamp/api-client`.
