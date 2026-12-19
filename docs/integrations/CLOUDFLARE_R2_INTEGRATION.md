# Cloudflare R2 Integration

> **STATUS: PLANNED — Adapter placeholder exists at `apps/api/src/integrations/r2/`. Not implemented yet.**

## Planned Design

- Access R2 behind a provider-agnostic S3-compatible **StorageService** interface (`putObject`, `getSignedUploadUrl`, `getSignedDownloadUrl`, `deleteObject`) so the storage provider can be swapped later without rewriting business logic.
- Prefix all tenant object keys strictly with `tenants/<tenantId>/<category>/<uuid>.<ext>`.
- Validate MIME types and file sizes server-side before issuing upload URLs.
- Keep private student documents non-public; serve via short-lived presigned URLs only after server-side tenant + RBAC checks.
