# 09 — Authentication & Authorization Rules

1. **Authentication provider:** Better Auth (foundation only in this phase). Do not implement custom password hashing or homegrown session crypto.
2. **Authorization model:** Role-based access control (RBAC) combined with tenant membership verification and, where needed, branch/resource ownership checks.
3. **Default deny.** Every API endpoint requires authentication and explicit permission checks unless deliberately marked public.
4. **Never trust client roles.** Role flags sent from browsers or mobile apps are strictly ignored; roles are loaded server-side from verified memberships.
5. **Cookie & token hygiene:** Use `HttpOnly`, `Secure` (in production), and appropriate `SameSite` flags for web sessions. Store mobile tokens only in secure OS keychain/keystore storage.
6. **Least privilege:** Grant each role (`teacher`, `accountant`, `receptionist`, etc.) only the minimum permissions required.
7. **Audit privileged changes:** Role assignments, password resets, tenant suspensions, and financial overrides must emit audit log events.
