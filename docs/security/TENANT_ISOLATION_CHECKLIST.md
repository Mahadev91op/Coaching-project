# Tenant Isolation Checklist

Run this checklist for every new API endpoint, DB migration, background job, or storage operation:

- [ ] Does the table/model include a non-null indexed `tenant_id` column?
- [ ] Is `tenantId` derived strictly server-side (never trusted from client body/query/header)?
- [ ] Does every repository query filter explicitly by `tenantId`?
- [ ] Are unique constraints scoped by `tenant_id` where appropriate?
- [ ] When linking two records, are both verified to belong to the same `tenantId`?
- [ ] Are Cloudflare R2 object keys prefixed with `tenants/<tenantId>/...`?
- [ ] Do background job payloads carry `tenantId` and re-establish context?
- [ ] Are negative tests written proving Tenant A cannot access Tenant B's records?
- [ ] Are cross-tenant platform-admin actions gated separately and audit-logged?
