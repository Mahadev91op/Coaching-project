# Multi-Tenant Architecture

> **STATUS: PLANNED — Design specification. Not implemented yet.**

## 1. What Tenant Isolation Means

DevSamp Coaching Platform serves multiple coaching institutes from a single shared codebase and PostgreSQL database (shared-schema multi-tenancy). **Tenant isolation** guarantees that Institute A can never read, infer, modify, or delete Institute B's students, staff, courses, payments, documents, reports, or settings — whether through UI manipulation, API tampering, background jobs, or misconfigured queries.

## 2. Institute Identification

- **Authenticated requests (Web & Mobile):** Resolved from the verified server-side session and the actor's tenant membership record.
- **Public institute pages (future):** Resolved from verified hostnames (`<slug>.devsamp.app` or verified custom domain mapping) via a server-side lookup table.
- **Platform Admin requests:** Operate outside a single tenant context only under dedicated `/api/v1/platform-admin/*` endpoints with mandatory audit logging.

## 3. Establishing Tenant Context Server-Side

1. Authentication middleware verifies the session (Better Auth).
2. Membership middleware loads the user's active tenant membership, role, and branch scope from the database.
3. The server constructs an immutable `TenantContext` (`{ tenantId, instituteSlug }`) and attaches it to the request context.
4. Downstream services and repositories accept `tenantId` explicitly from that verified context.

## 4. Associating `tenantId` with Records

- Every tenant-owned table includes `tenant_id UUID NOT NULL REFERENCES tenants(id)`.
- Composite indexes start with `tenant_id` (e.g., `(tenant_id, created_at)`, `(tenant_id, batch_id)`).
- Unique constraints are scoped per tenant (e.g., `UNIQUE (tenant_id, roll_number)`).

## 5. Preventing Cross-Tenant Data Access

- **Explicit scoping:** Every repository query includes `WHERE tenant_id = $tenantId`.
- **Cross-reference validation:** When linking two entities (e.g., enrolling a student in a batch), the server confirms **both** records belong to the same `tenantId`.
- **Object storage prefixes:** Cloudflare R2 keys are prefixed `tenants/<tenantId>/<category>/<uuid>`.
- **Automated negative tests:** Every tenant-scoped endpoint requires integration tests proving Tenant A receives `403`/`404` when requesting Tenant B's IDs.

## 6. Why Client-Supplied `tenantId` Cannot Be Trusted

Any client-editable field (URL query param, request body `tenantId`, `localStorage`, or custom HTTP header) can be forged using browser DevTools or `curl`. Changing a `tenantId` in the browser must **never** change which institute's data is returned. If a user belongs to multiple institutes, switching tenants requires a server-verified membership check and session/active-tenant update.

## 7. Authorization & Tenant Checks

Tenant isolation and RBAC work together:

1. Is the actor authenticated?
2. Is the actor an active member of the target tenant?
3. Does the actor's role/permission allow this action?
4. Does the actor have branch/resource scope (e.g., a teacher viewing their assigned batch)?

## 8. Background Jobs

- Every queued job payload includes `tenantId`, `actorUserId`, and `correlationId`.
- Job workers re-verify tenant status (e.g., not suspended) and execute queries using explicit `tenantId` scoping — never ambient global state.

## 9. Audit Logging

Security-sensitive and cross-tenant actions emit immutable audit records storing `tenantId`, `actorUserId`, `actorRole`, `action`, `resourceType`, `resourceId`, `metadata` (redacted), `ipAddress`, `requestId`, and `createdAt`.

## 10. Platform Administrators vs. Institute Administrators

| Aspect       | Platform Admin (DevSamp)                                      | Institute Admin (Tenant)                                 |
| ------------ | ------------------------------------------------------------- | -------------------------------------------------------- |
| Scope        | Cross-tenant (explicitly gated)                               | Single institute (`tenantId`)                            |
| Routes       | `/api/v1/platform-admin/*`                                    | `/api/v1/*`                                              |
| Capabilities | Provision/suspend tenants, billing plans, support diagnostics | Manage institute users, courses, batches, fees, settings |
| Audit        | Mandatory on every cross-tenant access                        | Mandatory on privileged tenant actions                   |

## 11. Future Custom Domains & Branding

- Each tenant will own a `tenant_domains` mapping (`hostname`, `verified`, `isPrimary`) and a `tenant_branding` record (logo R2 key, primary/neutral colors, institute display name).
- Custom domains require DNS verification before activation to prevent domain hijacking across tenants.

## 12. PostgreSQL Row Level Security (Defense in Depth)

PostgreSQL Row Level Security (RLS) is planned as an **additional safety net** using a transaction-local setting (e.g., `SET LOCAL app.current_tenant_id = ...`). However, **RLS does NOT replace application-level authorization, repository scoping, or automated isolation tests.**
