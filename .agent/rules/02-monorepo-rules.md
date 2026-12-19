# 02 — Monorepo Rules

1. **Single package manager:** Use `pnpm` workspaces exclusively. Do not run `npm install` or `yarn` inside workspaces.
2. **Task orchestration:** Run cross-workspace `dev`, `build`, `lint`, `typecheck`, `test`, and `clean` through Turborepo from the root `package.json`.
3. **Workspace references:** Reference internal packages with `"workspace:*"` (e.g., `"@devsamp/types": "workspace:*"`).
4. **Strict acyclic DAG:** Follow allowed dependency directions:
   - `config`, `types` -> no internal deps
   - `validation` -> `zod` (optionally `config`)
   - `shared` -> `types`
   - `api-client` -> `types`, `shared`
   - `database` -> `types`, `config` (server-only!)
   - `auth` -> `types`, `config`
   - `ui-web` -> `types`, `shared`, `react` (web-only!)
   - `ui-mobile` -> `types`, `shared`, `react` (mobile-only!)
   - `apps/*` -> appropriate `packages/*`
5. **No cross-app imports.** Apps may never import directly from another app's `src/`. Share code via `packages/`.
6. **Server-only guard:** Never import `@devsamp/database` from `apps/mobile` or web client components.
