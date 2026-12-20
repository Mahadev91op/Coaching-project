# Architecture Decision Records (ADRs)

## ADR-001: Modular Monolith over Microservices

- **Status:** Accepted
- **Decision:** Build the backend as a single Hono modular monolith (`apps/api`).
- **Rationale:** Faster iteration, simpler local dev, single DB transactions across academic/finance domains, lower ops cost. Clean module boundaries preserve future extraction options.

## ADR-002: Separate `ui-web` and `ui-mobile` Packages

- **Status:** Accepted
- **Decision:** Maintain separate `@devsamp/ui-web` (React + Tailwind v4 + shadcn/ui) and `@devsamp/ui-mobile` (React Native + React Native Paper) packages.
- **Rationale:** Rendering engines and accessibility primitives differ between web DOM and native iOS/Android. Visual consistency is shared through `DESIGN_SYSTEM.md`.

## ADR-003: Single Admin Web App for Staff & Teacher Roles

- **Status:** Accepted
- **Decision:** Host Owner, Admin, Coordinator, Teacher, Accountant, Receptionist, Counsellor, Branch Manager, and Support Staff experiences inside `apps/admin-web`.
- **Rationale:** Avoids duplicating layouts, auth flows, and deployment pipelines while supporting role-specific navigation and layouts.

## ADR-004: Hono as Backend API Framework

- **Status:** Accepted
- **Decision:** Use Hono (`hono` + `@hono/node-server`) with TypeScript and Zod inside `apps/api`.
- **Rationale:** Lightweight, Web Standards-based, strong TypeScript inference, excellent compatibility with Better Auth and Node.js/Docker deployments.

## ADR-005: Shared-Schema Multi-Tenancy with `tenant_id`

- **Status:** Accepted
- **Decision:** Isolate coaching institutes in PostgreSQL using mandatory `tenant_id` columns, explicit repository scoping, automated cross-tenant tests, and planned RLS defense in depth.
- **Rationale:** Cost-effective and operationally manageable for many coaching institutes while preserving strong isolation guarantees when paired with strict server-side checks.

## ADR-006: Version Selection & Compatibility Adjustments

- **Status:** Accepted (2026-12-19)
- **Context:** Latest stable versions verified from npm registry during scaffold setup: `next@16.5.3`, `react@19.3.1`, `expo@58.1.4`, `expo-router@58.1.1`, `react-native@0.89.1`, `tailwindcss@4.3.5`.
- **Node/pnpm:** Machine runs Node `v26.3.0` and `pnpm@12.14.0` (engines require `node >= 20`, `pnpm >= 9`).
