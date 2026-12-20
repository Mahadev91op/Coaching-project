# Security Policy

## Reporting a Vulnerability

Do **not** open public issues for security vulnerabilities, especially tenant-isolation bypasses, authorization flaws, or exposed credentials.

Report security issues privately to the DevSamp security maintainers with:

1. Affected application or package (`apps/api`, `apps/student-web`, `apps/admin-web`, `apps/mobile`, `packages/*`).
2. Reproduction steps and impact assessment (especially cross-tenant impact).
3. Suggested remediation if known.

## Secrets Handling

- Never commit `.env`, `.env.local`, private keys, database connection strings, Razorpay secrets, R2 credentials, or `BETTER_AUTH_SECRET`.
- If a secret is ever committed accidentally, **rotate it immediately** and purge it from repository history.

## Security Expectations

- Strict multi-tenant isolation enforced server-side (`tenantId` never trusted from client input).
- Role-based access control enforced on the backend for every protected action.
- Input validation via Zod on all API endpoints, webhooks, and configuration.
- Audit logging planned for privileged and cross-boundary operations.
- See `docs/security/SECURITY_ARCHITECTURE.md` and `docs/security/TENANT_ISOLATION_CHECKLIST.md`.
