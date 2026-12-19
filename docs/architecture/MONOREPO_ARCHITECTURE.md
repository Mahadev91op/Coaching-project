# Monorepo Architecture

Managed with **pnpm workspaces** and **Turborepo**.

## Top-Level Layout

- `apps/` — Deployable applications (`student-web`, `admin-web`, `mobile`, `api`).
- `packages/` — Reusable internal libraries (`config`, `types`, `validation`, `shared`, `api-client`, `database`, `auth`, `ui-web`, `ui-mobile`, `eslint-config`, `typescript-config`).
- `docs/` — Technical, architectural, security, integration, testing, and deployment documentation.
- `.agent/` — AI coding agent rules (26 files) and step-by-step workflows (12 files).
- `infrastructure/` — Containerization and local development service definitions.
- `scripts/` — Repository automation helpers (planned).

## Task Pipeline (`turbo.json`)

- `build` — Respects topological dependencies (`^build`), caches `.next/**` and `dist/**`.
- `dev` — Persistent, uncached parallel dev servers.
- `lint`, `typecheck`, `test` — Depend on `^build` so shared packages compile before consumers validate.
- `test:e2e` — Runs after `build`, uncached.
- `clean` — Removes build artifacts.
