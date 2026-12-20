# DevSamp Coaching Platform

Multi-tenant Coaching Institute Management SaaS platform monorepo built with **pnpm workspaces**, **Turborepo**, **Next.js 16**, **React 19**, **Tailwind CSS v4**, **Expo + React Native**, **Hono**, **TypeScript**, and **Zod**.

> **Current Status:** The project foundation is complete, but the actual product features have not been developed yet.

## Monorepo Structure

```text
devsamp-coaching-platform/
├── apps/
│   ├── student-web/      # Next.js 16 student-facing learning portal (port 3000)
│   ├── admin-web/        # Next.js 16 institute admin/teacher/staff console (port 3001)
│   ├── mobile/           # Expo SDK 58 React Native app (Android & iOS)
│   └── api/              # Hono modular monolith backend API (port 4000)
├── packages/
│   ├── api-client/       # Typed HTTP client foundation
│   ├── auth/             # Better Auth types & contract foundation
│   ├── config/           # Shared immutable constants & roles
│   ├── database/         # Drizzle ORM configuration foundation (PostgreSQL/Neon)
│   ├── eslint-config/    # Shared ESLint 9 flat configs
│   ├── shared/           # Cross-platform pure utilities
│   ├── types/            # Shared TypeScript contracts
│   ├── typescript-config/# Shared tsconfig presets
│   ├── ui-mobile/        # Reusable React Native UI package foundation
│   ├── ui-web/           # Reusable React web UI package foundation
│   └── validation/       # Shared Zod validation schemas
├── docs/                 # Architecture, database, multi-tenancy, security, API, integration, testing, deployment docs
├── .agent/               # AI coding agent rules (26) and workflows (12)
├── infrastructure/       # Local PostgreSQL Docker Compose template
├── scripts/              # Automation script placeholder directory
├── .github/              # CI workflow & issue templates
├── .vscode/              # Recommended editor settings & extensions
├── AGENTS.md             # Primary engineering contract for AI agents
└── GEMINI.md             # Gemini / Antigravity agent guidance
```

> **Note:** The existing `Files/` directory contains user-provided reference PDFs and is left untouched.

## Quick Start

1. **Prerequisites:** Node.js `>= 20.0.0`, pnpm `>= 9.0.0`.
2. **Copy env template:**
   ```bash
   cp .env.example .env
   ```
3. **Install dependencies:**
   ```bash
   pnpm install
   ```
4. **Run all apps in development mode:**
   ```bash
   pnpm dev
   ```

## Root Scripts

| Command             | Description                                    |
| ------------------- | ---------------------------------------------- |
| `pnpm dev`          | Start all apps in dev mode via Turborepo       |
| `pnpm build`        | Build shared packages and apps                 |
| `pnpm lint`         | Run ESLint across workspaces                   |
| `pnpm typecheck`    | Run strict TypeScript checks across workspaces |
| `pnpm test`         | Run Vitest unit/smoke tests                    |
| `pnpm test:e2e`     | Run Playwright E2E test suites                 |
| `pnpm format`       | Format repository files with Prettier          |
| `pnpm format:check` | Verify Prettier formatting                     |
| `pnpm clean`        | Remove build outputs and caches                |

## Documentation

- Primary agent contract: [`AGENTS.md`](./AGENTS.md)
- Gemini / Antigravity guidance: [`GEMINI.md`](./GEMINI.md)
- Multi-tenant architecture: [`docs/multi-tenancy/MULTI_TENANT_ARCHITECTURE.md`](./docs/multi-tenancy/MULTI_TENANT_ARCHITECTURE.md)
- Database architecture: [`docs/database/DATABASE_ARCHITECTURE.md`](./docs/database/DATABASE_ARCHITECTURE.md)
- Design system: [`docs/applications/DESIGN_SYSTEM.md`](./docs/applications/DESIGN_SYSTEM.md)
- Local setup: [`docs/development/LOCAL_SETUP.md`](./docs/development/LOCAL_SETUP.md)
- Security policy: [`SECURITY.md`](./SECURITY.md)
