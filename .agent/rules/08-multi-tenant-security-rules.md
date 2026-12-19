# 08 — Multi-Tenant Security Rules

1. **Zero trust in client tenant identifiers.** Never authorize or filter queries solely on a `tenantId` sent in a request body, query string, or editable header.
2. **Server-side tenant context.** Derive `tenantId` from the verified user session/membership (or verified host/domain mapping for public institute pages).
3. **Mandatory scoping.** Every repository method touching tenant-owned data must require `tenantId` as an explicit parameter and apply `eq(table.tenantId, tenantId)`.
4. **Cross-tenant resource references.** When linking records (e.g., assigning a student to a batch), verify **both** records belong to the same `tenantId`.
5. **Background jobs.** Serialize `tenantId` in job payloads and re-establish verified tenant context before executing job queries.
6. **Defense in depth.** PostgreSQL Row Level Security (RLS) is planned as an additional layer, NOT a replacement for application-level authorization and scoping.
7. **Platform Admin separation.** Platform administrator endpoints live separately under `platform-admin`, require explicit `isPlatformAdmin` checks, and write audit log entries for every cross-tenant action.
8. **Testing requirement.** Every tenant-scoped endpoint must have negative tests proving Tenant A cannot read, update, or delete Tenant B's records.
