# AGENTS.md — DevSamp Coaching Platform

Primary engineering contract for all AI coding agents and human contributors working in this repository.

## 1. Product Overview

**DevSamp Coaching Platform** is a multi-tenant SaaS platform for coaching institutes. DevSamp owns and maintains the core software. Multiple coaching institutes operate on the same platform with strict tenant isolation and per-institute branding, profiles, students, teachers, staff, courses, batches, academic data, learning materials, recorded videos, live classes, tests, results, attendance, fees, payments, notifications, reports, and settings.

**Current phase:** Foundation scaffold only. Product features, business logic, database tables, authentication flows, and UI screens are **NOT** implemented yet.

## 2. Project Architecture

- **Architecture style:** Modular monolith (NO premature microservices).
- **Monorepo:** `pnpm` workspaces + Turborepo.
- **Applications:**
  - `apps/student-web` — Next.js 16 App Router, React 19, Tailwind CSS v4, Lucide React, TanStack Query, Zod.
  - `apps/admin-web` — Next.js 16 App Router (Owner, Admin, Academic Coordinator, Teacher, Accountant, Receptionist, Counsellor, Branch Manager, Support Staff).
  - `apps/mobile` — Expo SDK 58, React Native, Expo Router, React Native Paper, TanStack Query, Zod (Android & iOS).
  - `apps/api` — Node.js + Hono + TypeScript + Zod modular monolith.
- **Shared packages (`packages/`):** `typescript-config`, `eslint-config`, `config`, `types`, `validation`, `shared`, `api-client`, `database`, `auth`, `ui-web`, `ui-mobile`.

## 3. Non-Negotiable Rules

1. **Tenant Isolation First:** Never trust client-supplied `tenantId`, role, or permissions. Always derive tenant context server-side from verified authentication/session/domain resolution and scope every tenant-owned query by `tenantId`.
2. **Server-Side Authorization:** UI hiding is NOT security. Enforce RBAC + tenant checks inside `apps/api` for every protected endpoint and job.
3. **Database Boundary:** Only server-side code (`apps/api`) may import `@devsamp/database`. Never import it into web client components or `apps/mobile`.
4. **Web vs. Mobile UI Separation:** Keep web components in `@devsamp/ui-web` and React Native components in `@devsamp/ui-mobile`. Never mix DOM and React Native imports.
5. **No Circular Dependencies:** Follow the acyclic DAG documented in `docs/architecture/SHARED_PACKAGE_GUIDELINES.md`.
6. **TypeScript Strictness:** `strict: true`, `noUncheckedIndexedAccess: true`. Never use `any` without documented justification; never suppress type/lint errors casually.
7. **Centralized Validation:** Validate all external inputs (HTTP params, query, body, env vars, webhooks) with Zod. Reuse schemas from `@devsamp/validation` across client and server.
8. **No Secrets in Code:** Never commit `.env` files, real API keys, Razorpay secrets, R2 keys, or database URLs. Use `.env.example` placeholders only.
9. **External Content Protection Realism:** YouTube Unlisted and Google Drive links are NOT DRM. Document and enforce realistic access expectations; never claim they prevent link sharing.
10. **Scope Discipline:** Do not build unrequested features, mock dashboards, or dummy production data. Mark unimplemented designs clearly as `STATUS: PLANNED`.

## 4. Coding & Naming Conventions

- **Files/folders:** `kebab-case` for directories, routes, and non-component modules; `PascalCase` for React components; `camelCase` for functions/variables; `UPPER_SNAKE_CASE` for immutable constants.
- **API modules:** `src/modules/<module>/<module>.{routes,service,repository,schema,types,test}.ts`.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `perf:`, `security:`).
- **Formatting:** Prettier (2 spaces, double quotes, semicolons, trailing commas, LF).

## 5. Required Reading Before Making Changes

Consult the relevant rule file under `.agent/rules/` and workflow under `.agent/workflows/`:

- Start with `.agent/rules/00-project-overview.md` and `.agent/rules/01-architecture-rules.md`.
- For backend/DB work: `06-backend-api-rules.md`, `07-database-drizzle-rules.md`, `08-multi-tenant-security-rules.md`, `09-authentication-authorization-rules.md`.
- For frontend/mobile: `04-nextjs-web-rules.md`, `05-react-native-expo-rules.md`, `10-ui-ux-design-rules.md`, `15-accessibility-rules.md`.
- For releases/reviews: `13-testing-quality-rules.md`, `19-git-commit-rules.md`, `20-code-review-rules.md`.

## 6. Forbidden Shortcuts

- Disabling ESLint or TypeScript checks to make a build pass.
- Querying tenant-owned tables without `tenantId` filters.
- Putting business logic directly in route handlers or React components.
- Duplicating shared utilities or Zod schemas across apps.
- Installing duplicate libraries for the same concern or unrequested heavy dependencies.
- Committing real credentials or claiming tests passed without actually running them.

## 7. Definition of Done

A change is complete only when:

1. It respects tenant isolation, RBAC, and package boundaries.
2. Inputs are validated with Zod and errors follow the standard API contract.
3. Relevant unit/integration/E2E tests are added or updated.
4. `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` (for affected workspaces) pass with real evidence.
5. Relevant documentation under `docs/` or `README.md` is updated.
