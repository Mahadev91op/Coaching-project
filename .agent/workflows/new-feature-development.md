# Workflow: New Feature Development

1. **Read context:** Review `AGENTS.md`, `01-architecture-rules.md`, and `08-multi-tenant-security-rules.md`.
2. **Confirm scope & multi-tenancy:** Identify affected apps/packages, `tenantId` ownership, roles permitted, and acceptance criteria.
3. **Design contracts first:** Define shared types (`@devsamp/types`), Zod schemas (`@devsamp/validation`), and API envelope before coding UI.
4. **Database layer (if needed):** Follow `database-change.md` workflow.
5. **Backend API:** Follow `api-development.md` workflow with tenant-scoped repositories and RBAC guards.
6. **Client implementation:** Follow `web-feature-development.md` and/or `mobile-feature-development.md`.
7. **Tests:** Add unit, integration (including cross-tenant denial), and targeted E2E tests.
8. **Verify:** Run `format:check`, `lint`, `typecheck`, `test`, and `build`.
9. **Document:** Update relevant `docs/` and `README.md` files.
