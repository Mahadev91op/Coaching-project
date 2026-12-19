# System Architecture

> **STATUS: PLANNED — Architectural blueprint reflected by the current monorepo scaffold.**

```mermaid
flowchart LR
  Mobile["apps/mobile (Expo RN)"] --> API["apps/api (Hono Modular Monolith)"]
  StudentWeb["apps/student-web (Next.js 16)"] --> API
  AdminWeb["apps/admin-web (Next.js 16)"] --> API
  API --> DB["PostgreSQL (Neon-compatible / Drizzle ORM)"]
  API --> Auth["Better Auth (Planned)"]
  API --> R2["Cloudflare R2 (Storage Abstraction)"]
  API --> Razorpay["Razorpay (Payments)"]
  API --> Email["Email Provider"]
  StudentWeb -.-> YT["YouTube Unlisted / Live"]
  Mobile -.-> YT
  StudentWeb -.-> Drive["Google Drive Links"]
  Mobile -.-> Drive
```

## Key Architectural Style

- **Modular Monolith:** One deployable backend (`apps/api`) organized by domain module. Avoids premature distributed-system complexity while keeping extraction seams clean.
- **Single Source of Truth:** All authorization, tenant scoping, validation, and data persistence happen inside `apps/api`.
- **Shared Contracts:** Types, Zod schemas, constants, and typed HTTP client live in `packages/`.
