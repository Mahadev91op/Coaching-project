# Security Testing

> **STATUS: PLANNED — Mandatory for every feature once auth and database modules are built.**

- Cross-tenant negative tests (Tenant A must fail to read/write/delete Tenant B's IDs).
- Privilege escalation tests (Student cannot call Admin/Teacher endpoints).
- Tampered `tenantId` / `role` payload tests (server must ignore client overrides).
- Auth/session expiration, CSRF, and rate-limiting checks.
- Dependency vulnerability auditing during releases.
