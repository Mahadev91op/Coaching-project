# `@devsamp/database`

Centralized Drizzle ORM database configuration, connection helpers, and schema foundation for PostgreSQL (Neon-compatible).

STATUS: PLANNED — No production tables or migrations are implemented in this scaffold.

## Allowed Dependencies

- `@devsamp/config`
- `@devsamp/types`
- `drizzle-orm`

## Security Rules

- Only server-side applications (`apps/api`) may import this package.
- Never import `@devsamp/database` inside client components, `apps/student-web` client code, `apps/admin-web` client code, or `apps/mobile`.
