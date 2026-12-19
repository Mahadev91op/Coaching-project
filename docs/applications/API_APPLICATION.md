# API Application (`apps/api`)

> **STATUS: Foundation scaffold initialized with `/health` verification route. Business modules are PLANNED — Not implemented yet.**

- **Stack:** Node.js, Hono, TypeScript, Zod, Vitest.
- **Architecture:** Modular monolith organized under `src/modules/` (31 domain module directories prepared).
- **Integrations (`src/integrations/`):** Isolated adapters planned for `r2`, `razorpay`, `youtube`, `google-drive`, and `email`.
- **Database:** Connects to PostgreSQL (Neon-compatible) via `@devsamp/database` (Drizzle ORM).
