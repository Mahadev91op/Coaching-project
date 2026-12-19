# Audit Logging

> **STATUS: PLANNED — Audit log table and emission helpers are not implemented yet.**

## Events to Audit

- Authentication events (login failures, password resets, suspicious sessions).
- Role/permission assignments and membership activations/removals.
- Tenant creation, suspension, branding/domain updates.
- Financial mutations (fee adjustments, discounts, refunds, payment webhook reconciliations).
- Privileged platform-admin cross-tenant access.
- Bulk exports and soft/hard deletions.

## Record Shape (Planned)

`id`, `tenant_id` (nullable only for platform-level events), `actor_user_id`, `actor_role`, `action`, `resource_type`, `resource_id`, `metadata` (redacted JSONB), `ip_address`, `request_id`, `created_at`.
