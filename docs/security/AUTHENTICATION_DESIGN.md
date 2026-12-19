# Authentication Design

> **STATUS: PLANNED — Better Auth integration is not implemented yet.**

- **Library:** Better Auth (shared types/contracts in `@devsamp/auth`).
- **Web (`student-web`, `admin-web`):** Secure cookie-based sessions with CSRF protections.
- **Mobile (`apps/mobile`):** Secure token exchange stored only in OS secure storage (`expo-secure-store`).
- **Accounts & Sessions:** Stored in PostgreSQL via Drizzle ORM adapters.
- **Password & Recovery:** Delegated to Better Auth hashing and verified reset flows (no custom crypto).
- **Multi-institute membership:** One user account may hold memberships in one or more tenants; active tenant switching must be verified server-side.
