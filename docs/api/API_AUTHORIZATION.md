# API Authorization

> **STATUS: PLANNED — Middleware guards will be implemented with Better Auth.**

## Request Security Pipeline

1. Assign `requestId` and structured logger.
2. Enforce rate limits and CORS allowlist.
3. Verify authentication session/token (`401` if missing/invalid).
4. Resolve verified `tenantId` and active membership (`403` if inactive/mismatch).
5. Check required role/permission and branch/resource ownership (`403` if denied).
6. Validate input with Zod (`400`/`422`).
7. Execute service + tenant-scoped repository query.
8. Record audit log if privileged action.
