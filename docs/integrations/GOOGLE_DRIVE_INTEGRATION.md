# Google Drive Integration (PDF Notes & Documents)

> **STATUS: PLANNED — Adapter placeholder exists at `apps/api/src/integrations/google-drive/`. Not implemented yet.**

## Planned Usage

- Teachers/admins attach external Google Drive links for PDF notes, worksheets, and reference documents.
- Links are validated and scoped to `tenantId`, course, subject, or chapter in PostgreSQL.

## Security & Content Protection Limitations (IMPORTANT)

**External Google Drive links do NOT provide complete content protection:**

- Access depends entirely on the institute's Google Drive sharing permissions.
- "Anyone with the link" URLs can be forwarded, downloaded, printed, and redistributed freely.
- Removing a student from a batch does **not** stop them from reusing a previously copied Drive link.
- Drive rate limits, broken permissions, or deleted files outside DevSamp can break student access without warning.

For sensitive or paid-only documents requiring strict tenant access control and expiring downloads, store files in **Cloudflare R2** and serve short-lived signed URLs from `apps/api`.
